import ts from "@typescript/typescript6";

type Field = { name: string; type: string; optional: boolean; defaultValue?: string };
type ComponentProps = { component: string; fields: Field[]; conditions: string[] };

/**
 * Catalog the props declared by exported components in this file. Resolve local, non-generic aliases and interfaces.
 * Keep unions intact so, for example, DialogContent's closeLabel stays tied to showCloseButton. Inherited React and
 * library props, mapped types and imported aliases are left to the source and the consumer's type checker.
 */
export function componentProps(code: string): ComponentProps[] {
  const file = ts.createSourceFile("component.tsx", code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const printer = ts.createPrinter({ removeComments: true });
  const print = (node: ts.Node) => printer.printNode(ts.EmitHint.Unspecified, node, file);
  const local = new Map<string, ts.InterfaceDeclaration | ts.TypeAliasDeclaration>();
  const exported = new Map<string, string>();
  for (const statement of file.statements) {
    if (ts.isTypeAliasDeclaration(statement) || ts.isInterfaceDeclaration(statement)) {
      if (!statement.typeParameters) local.set(statement.name.text, statement);
    } else if (
      ts.isFunctionDeclaration(statement) &&
      statement.name &&
      statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
    ) {
      exported.set(statement.name.text, statement.name.text);
    } else if (
      ts.isExportDeclaration(statement) &&
      !statement.moduleSpecifier &&
      !statement.isTypeOnly &&
      statement.exportClause &&
      ts.isNamedExports(statement.exportClause)
    ) {
      for (const item of statement.exportClause.elements) {
        if (!item.isTypeOnly) exported.set((item.propertyName ?? item.name).text, item.name.text);
      }
    }
  }

  // Expand only the shape of the props, leaving field types as written. Each branch has its own
  // ancestry so a shared alias can appear on both sides of a union without following cycles.
  function expand(node: ts.TypeNode, ancestors: readonly string[] = []): ts.TypeNode {
    if (ts.isParenthesizedTypeNode(node)) return ts.factory.createParenthesizedType(expand(node.type, ancestors));
    if (ts.isUnionTypeNode(node))
      return ts.factory.createUnionTypeNode(node.types.map((type) => expand(type, ancestors)));
    if (ts.isIntersectionTypeNode(node)) {
      return ts.factory.createIntersectionTypeNode(node.types.map((type) => expand(type, ancestors)));
    }
    if (!ts.isTypeReferenceNode(node) || !ts.isIdentifier(node.typeName)) return node;
    const name = node.typeName.text;
    const definition = local.get(name);
    if (!definition || ancestors.includes(name)) return node;
    return ts.isInterfaceDeclaration(definition)
      ? ts.factory.createTypeLiteralNode(definition.members)
      : expand(definition.type, [...ancestors, name]);
  }

  const result: ComponentProps[] = [];
  for (const statement of file.statements) {
    if (!ts.isFunctionDeclaration(statement) || !statement.name || !statement.body) continue;
    const component = exported.get(statement.name.text);
    const parameter = statement.parameters[0];
    if (!component || !/^[A-Z]/.test(component) || !parameter?.type) continue;

    const defaults = new Map<string, string>();
    if (ts.isObjectBindingPattern(parameter.name)) {
      for (const binding of parameter.name.elements) {
        if (!binding.initializer) continue;
        const key = binding.propertyName ?? binding.name;
        if (ts.isIdentifier(key) || ts.isStringLiteral(key)) defaults.set(key.text, print(binding.initializer));
      }
    }

    const fields = new Map<string, Field>();
    const conditions: string[] = [];
    function collect(node: ts.TypeNode) {
      if (ts.isParenthesizedTypeNode(node)) collect(node.type);
      if (ts.isIntersectionTypeNode(node)) node.types.forEach(collect);
      if (ts.isUnionTypeNode(node)) conditions.push(print(node));
      if (!ts.isTypeLiteralNode(node)) return;
      for (const member of node.members) {
        if (!ts.isPropertySignature(member) || !member.type) continue;
        if (!ts.isIdentifier(member.name) && !ts.isStringLiteral(member.name)) continue;
        const name = member.name.text;
        fields.set(name, {
          name,
          type: print(member.type),
          optional: Boolean(member.questionToken),
          defaultValue: defaults.get(name),
        });
      }
    }
    collect(expand(parameter.type));
    if (fields.size || conditions.length) result.push({ component, fields: [...fields.values()], conditions });
  }
  return result;
}

import { load } from 'js-yaml';

export function parseOpenApiSpec(specText) {
  const doc = load(specText);
  const endpoints = {};
  const relations = [];

  if (!doc || !doc.paths) {
    return { tables: endpoints, relations };
  }

  for (const [routePath, methods] of Object.entries(doc.paths)) {
    for (const [method, details] of Object.entries(methods)) {
      const endpointName = `${method.toUpperCase()} ${routePath}`;
      const fields = {};

      // Extract query/path parameters
      if (Array.isArray(details.parameters)) {
        for (const param of details.parameters) {
          fields[param.name] = {
            type: `${param.in} (${param.schema?.type || 'any'})`,
          };
        }
      }

      // Extract JSON request body properties
      const reqProps =
        details.requestBody?.content?.['application/json']?.schema?.properties;
      if (reqProps) {
        for (const [propName, propInfo] of Object.entries(reqProps)) {
          fields[propName] = { type: `body (${propInfo.type || 'any'})` };
        }
      }

      // Link API endpoint to matching DB table if x-maps-to is provided
      const targetTable = details['x-maps-to'];
      if (targetTable) {
        relations.push({
          id: `${endpointName}->${targetTable}`,
          source: endpointName,
          target: targetTable,
          label: 'API -> DB',
        });
      }

      endpoints[endpointName] = { name: endpointName, columns: fields };
    }
  }

  return { tables: endpoints, relations };
}

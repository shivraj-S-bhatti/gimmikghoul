import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { invoke, tools } from './position.mjs';
const server = new McpServer({ name: 'gimmikghoul', version: '1.0.0' });
for (const [name, tool] of Object.entries(tools)) {
  server.registerTool(
    name,
    {
      description: tool.description,
      inputSchema: tool.schema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (args) => {
      try {
        return { content: [{ type: 'text', text: JSON.stringify(invoke(name, args)) }] };
      } catch (e) {
        return { isError: true, content: [{ type: 'text', text: e.message }] };
      }
    },
  );
}
await server.connect(new StdioServerTransport());

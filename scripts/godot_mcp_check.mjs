import {Client} from '../.local/tools/godot-mcp-install/node_modules/@modelcontextprotocol/sdk/dist/client/index.js';
import {StdioClientTransport} from '../.local/tools/godot-mcp-install/node_modules/@modelcontextprotocol/sdk/dist/client/stdio.js';
import path from 'node:path';
const client=new Client({name:'office-bureau-development',version:'1.0.0'},{capabilities:{}});
const transport=new StdioClientTransport({command:process.execPath,args:[path.resolve('.local/tools/godot-mcp-install/node_modules/@coding-solo/godot-mcp/build/index.js')],env:{...process.env,GODOT_PATH:path.resolve('.local/tools/godot/Godot_v4.8-stable_win64_console.exe')}});
await client.connect(transport);
console.log('Connected Godot MCP tools:',(await client.listTools()).tools.map(tool=>tool.name).join(', '));
console.log(JSON.stringify(await client.callTool({name:'get_godot_version',arguments:{}})));
await client.close();

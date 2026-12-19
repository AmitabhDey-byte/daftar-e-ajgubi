# Blender MCP setup reference

Upstream project: https://github.com/ahujasid/mcp-for-blender

The upstream README identifies the current PyPI package as `mcp-for-blender` (formerly `blender-mcp`). Its Windows manual flow uses `uvx mcp-for-blender install-addon` to copy the bundled add-on into Blender's user add-ons folder, then enables **Interface: MCP for Blender** in Blender Preferences. The add-on starts its socket server when Blender opens; if needed, use the 3D Viewport's MCP for Blender tab and click **Start MCP Server**.

The documented local stdio server command is `uvx mcp-for-blender`. The package expects Blender 3.0+ and Python 3.10+. Avoid the upstream automatic setup script here because it edits third-party MCP client configurations; configure only the current Manus task after the Blender add-on is installed.

This machine's official Blender Foundation installation reported Blender 5.3.1 at `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`; the available `uvx` launcher is `C:\Users\amita\AppData\Local\hermes\bin\uvx.EXE`.

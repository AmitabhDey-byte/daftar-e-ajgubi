import asyncio
import selectors
import uvicorn

if __name__=="__main__":
    server=uvicorn.Server(uvicorn.Config("backend.app:app",host="127.0.0.1",port=8000))
    asyncio.run(server.serve(),loop_factory=lambda:asyncio.SelectorEventLoop(selectors.SelectSelector()))

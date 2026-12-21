# transmission-api

A simplistic overengineered HTTP wrapper over transmission's
RPC server

## Why?
Because I wanted an easy way to make a tranmsission MCP tool-set,
but did not think that the only thing I needed was an HTTP client wrapper,
and a few config files.
I realized while testing this madness.

## How to use?

### As a client lib
```
npm i @control/transmission-api
```

### As a docker image
```
docker run -p 9091:9091 -v ./my/config/dir /etc/transmission jsmrcaga/transmission-api
```

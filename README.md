# ReflectionService-Missing-Piece
Some of what Roblox's [ReflectionService](https://create.roblox.com/docs/reference/engine/classes/ReflectionService) is missing

1. Descriptions / Tooltips from [api-doc.json](sources/api-doc.json)
2. `PropertyOrder` from [ReflectionMetadata.xml](sources/ReflectionMetadata.xml)
3. Some more like method & event params & returns descriptions

## Format (compact)
Each type has it's own json file in `pieces/`

[properties.json](pieces/classes.json)
```json
{
    "Class": {
      "Property": "${PropertyOrder}_${Description/Tooltip}"
    }
}
```

[classes.json](pieces/classes.json)
```json
{
    "Class": "${ExplorerOrder}_${Description/Tooltip}"
}
```

you can figure out the rest

## How to update
The files are not always up-to-date, to update:

1. Clone the repo

2. Run sources/update.ts

3. Run pieces/update.ts

## How to use
Fetch using [HttpService](https://create.roblox.com/docs/reference/engine/classes/HttpService) in Roblox Studio:

```lua
local pieces = "https://raw.githubusercontent.com/vfx-designer/ReflectionService-Missing-Piece/main/pieces/"

local piece = "classes.json"

game:GetService("HttpService"):JSONDecode(
    HttpService:GetAsync(pieces..piece..".json")
)
```
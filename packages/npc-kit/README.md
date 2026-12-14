# @elderbots/npc-kit

Game characters that talk with Elderbots brains, in real time, offline, with no LLM. Every bot works: ELIZA, PARRY, Racter, Dr. Sbaitso, A.L.I.C.E. and Jabber, and their Naija versions (Mama Eliza, Pere, Akpos, Dokita Sabi, Ada, Amebo).

| Engine | What you use | Runs the bots |
| --- | --- | --- |
| three.js and any web game | `src/npc.js`, `src/three.js` | in the page |
| Godot 4 | `godot/addons/elderbots` | through the local NPC server |
| Unity | `unity/Elderbots` | through the local NPC server |
| Anything with HTTP (Unreal, Defold, Python) | `server/server.js` | through the local NPC server |

## Web and three.js

```js
import * as THREE from 'three';
import { Npc, nearest } from '@elderbots/npc-kit';
import { SpeechBubble } from '@elderbots/npc-kit/three';

const mama = await Npc.create('elizaNaija', { name: 'Mama Eliza' });
const bubble = new SpeechBubble(THREE, { object: mamaMesh, camera, container: stageElement, name: 'Mama Eliza' });
mama.on('say', (line) => bubble.say(line.text, { after: line.delay }));

mama.greet();
mama.hear('How far?');      // reply goes to 'say' and is returned
// every frame: bubble.update();
```

Each line comes as `{ from, to, text, spoken, delay, mood }`:

- `delay` is how long a person would take to type it, so the bubble shows "..." first.
- `spoken` is the line to read aloud (Dr. Sbaitso and Dokita Sabi set their own).
- `mood` is PARRY's and Pere's fear, anger, mistrust and hurt, for animation.

`converse(a, b, { turns })` makes two NPCs talk to each other. `nearest(position, npcs, radius, getPosition)` finds who the player is standing next to. Learning bots (Jabber, Amebo) can keep what they learned with `npc.save()` and `npc.load(data)`.

The demo in `examples/three` is a small Lagos compound: walk up to Mama Eliza, Pere or Dokita Sabi and type, while Amebo and Akpos gist under the mango tree. Run `npm run web` at the repo root and open http://localhost:8080/packages/npc-kit/examples/three/

## The NPC server (Godot, Unity and other engines)

Game engines that do not run JavaScript talk to a small server on the player's own machine:

```
npm run npc-server            # http://127.0.0.1:7701
```

| Call | Body | Answer |
| --- | --- | --- |
| `GET /bots` | | every bot with id, name, year, language |
| `POST /chat` | `{ bot, session, text }` | `{ session, reply, spoken, mood }` |
| `POST /reset` | `{ session }` | the greeting again |
| `POST /save` and `/load` | `{ session, data }` | what a learning bot learned |

`session` is any id the game picks, one per NPC. Leave `text` out to get the bot's greeting. Sessions are forgotten after 30 idle minutes.

To ship a game, bundle Node with it, or start the server from the game's launcher. A native GDScript and C# ELIZA engine, so the ELIZA and Sbaitso bots run with no server at all, is a possible next step.

## Godot 4

Copy `godot/addons/elderbots` into your project and turn it on in Project Settings, Plugins.

```gdscript
@onready var npc: ElderbotsNpc = $ElderbotsNpc   # set bot = "elizaNaija" in the inspector

func _ready():
    npc.replied.connect(func(text, spoken): $Bubble.text = text)
    npc.greet()

func _on_player_said(text: String):
    npc.say(text)
```

`ElderbotsBubble` is a ready-made Label3D bubble: add it to the character and point its `npc` at the ElderbotsNpc node. Signals: `replied(text, spoken)`, `mood_changed(mood)`, `failed(message)`.

## Unity

Copy `unity/Elderbots` into `Assets`. Add `ElderbotsNpc` to a character and set `bot`.

```csharp
var npc = GetComponent<Elderbots.ElderbotsNpc>();
npc.onReply.AddListener(text => bubble.text = text);
npc.Greet();
npc.Say("How far?");
```

`ElderbotsBubble` needs a TextMesh on a child above the head, and faces the camera. `onSpoken` gives the line for your text to speech, and `LastMood` gives PARRY's mood.

The Godot and Unity scripts were checked against each engine's API by reading, not run in the engines here; the server they call is covered by the tests.

## An NPC that talks with an Elderbots brain (Godot 4).
##
## Start the Elderbots NPC server on the same machine first:
##   node packages/npc-kit/server/server.js
## Then add this node to a character, pick a bot, and call say().
##
##   @onready var npc: ElderbotsNpc = $ElderbotsNpc
##   func _ready():
##       npc.replied.connect(func(text, spoken): $Label3D.text = text)
##       npc.greet()
##   func _on_player_typed(text):
##       npc.say(text)
class_name ElderbotsNpc
extends Node

## Emitted with the reply to show and the line to read aloud (Dr. Sbaitso sets
## its own; for other bots it is the same text). Empty reply means no greeting.
signal replied(text: String, spoken: String)
## Emitted by PARRY and Pere with fear, anger, mistrust and hurt (0 to 20).
signal mood_changed(mood: Dictionary)
## Emitted when the server cannot be reached or refuses the request.
signal failed(message: String)

## Bot id, as listed by GET /bots: elizaEn, elizaNaija, parryEn, parryNaija,
## racterEn, racterNaija, sbaitsoEn, sbaitsoNaija, aliceEn, aliceNaija,
## jabberEn, jabberNaija.
@export var bot := "elizaNaija"
## Where the Elderbots NPC server runs.
@export var server_url := "http://127.0.0.1:7701"
## One session per NPC. Leave empty to use the node's path.
@export var session_id := ""
## Show "..." for a moment before the reply, like someone typing.
@export var typing_delay := true
@export var chars_per_second := 28.0

var last_reply := ""
var busy := false
var _queue: Array[Dictionary] = []
var _http: HTTPRequest

func _ready() -> void:
	if session_id == "":
		session_id = str(get_path())
	_http = HTTPRequest.new()
	add_child(_http)
	_http.request_completed.connect(_on_done)

## Ask for the bot's opening line.
func greet() -> void:
	_send("/chat", {"bot": bot, "session": session_id})

## Say something to the NPC. The answer comes back through `replied`.
func say(text: String) -> void:
	_send("/chat", {"bot": bot, "session": session_id, "text": text})

## Forget the conversation and get the greeting again.
func reset() -> void:
	_send("/reset", {"bot": bot, "session": session_id})

func _send(path: String, body: Dictionary) -> void:
	if busy:
		_queue.append({"path": path, "body": body})
		return
	busy = true
	var headers := PackedStringArray(["Content-Type: application/json"])
	var err := _http.request(server_url + path, headers, HTTPClient.METHOD_POST, JSON.stringify(body))
	if err != OK:
		busy = false
		failed.emit("Could not reach the Elderbots server at %s (error %d)." % [server_url, err])

func _on_done(result: int, code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	busy = false
	var data = JSON.parse_string(body.get_string_from_utf8()) if body.size() > 0 else null
	if result != HTTPRequest.RESULT_SUCCESS or code != 200 or typeof(data) != TYPE_DICTIONARY:
		var msg := "Elderbots server error (result %d, HTTP %d)." % [result, code]
		if typeof(data) == TYPE_DICTIONARY and data.has("error"):
			msg = str(data["error"])
		failed.emit(msg)
	else:
		var text: String = data["reply"] if data.get("reply") != null else ""
		var spoken: String = data["spoken"] if data.get("spoken") != null else text
		if typeof(data.get("mood")) == TYPE_DICTIONARY:
			mood_changed.emit(data["mood"])
		last_reply = text
		if typing_delay and text != "":
			replied.emit("...", "")
			await get_tree().create_timer(clampf(text.length() / chars_per_second, 0.4, 3.5)).timeout
		replied.emit(text, spoken)
	if not _queue.is_empty():
		var next: Dictionary = _queue.pop_front()
		_send(next["path"], next["body"])

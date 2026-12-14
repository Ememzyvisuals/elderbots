## A speech bubble over a 3D character (Godot 4). Add it as a child of the
## character next to an ElderbotsNpc node, and set `npc` to that node.
class_name ElderbotsBubble
extends Label3D

@export var npc: ElderbotsNpc
## Seconds the reply stays up. 0 keeps it up.
@export var hold_seconds := 6.0

var _timer := 0.0

func _ready() -> void:
	billboard = BaseMaterial3D.BILLBOARD_ENABLED
	no_depth_test = true
	autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	width = 600.0
	pixel_size = 0.004
	outline_size = 12
	text = ""
	if npc:
		npc.replied.connect(_on_replied)

func _on_replied(reply: String, _spoken: String) -> void:
	text = reply
	_timer = hold_seconds if reply != "..." else 0.0

func _process(delta: float) -> void:
	if _timer > 0.0:
		_timer -= delta
		if _timer <= 0.0:
			text = ""

extends RefCounted
class_name BureauChaosCycle

const FIRST_FIGHT_SECONDS := 60.0
const GATHER_SECONDS := 38.0

var rng := RandomNumberGenerator.new()
var clock := 0.0
var next_start := 0.0
var armed := false
var fight_duration := 0.0
var phase := "quiet"
var phase_until := 0.0
var cycles := 0
var last_start := 0.0

func _init(seed_value: int = 1897) -> void:
	rng.seed = seed_value


func start_assignment() -> void:
	clock = 0.0
	phase = "quiet"
	phase_until = 0.0
	cycles = 0
	last_start = 0.0
	next_start = FIRST_FIGHT_SECONDS
	armed = true

func advance(delta: float,enabled: bool = true) -> String:
	if not enabled or not armed:return ""
	clock += delta
	if phase == "quiet" and clock >= next_start-GATHER_SECONDS:
		phase = "gathering"
		return "gathering"
	if phase == "gathering" and clock >= next_start:
		phase = "fighting"
		fight_duration = rng.randf_range(10.0,20.0)
		phase_until = clock+fight_duration
		cycles += 1
		last_start = clock
		return "fighting"
	if phase == "fighting" and clock >= phase_until:
		phase = "ghost"
		phase_until = clock+7.0
		return "ghost"
	if phase == "ghost" and clock >= phase_until:
		phase = "returning"
		return "returning"
	return ""

func returned() -> void:
	phase = "quiet"
	next_start = maxf(clock+40.0,last_start+rng.randf_range(180.0,240.0))

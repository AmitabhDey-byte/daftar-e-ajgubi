extends SceneTree
var game: Node
var errors: Array[String] = []

func _initialize() -> void:call_deferred("run")

func check(ok: bool,what: String) -> void:
	if not ok:errors.append(what)

func wait_for(predicate: Callable,limit: float) -> void:
	var end: float = game.clock+limit
	while game.clock < end and not predicate.call():await physics_frame

func run() -> void:
	Engine.time_scale = 5
	game = load("res://bureau.tscn").instantiate()
	root.add_child(game)
	await physics_frame
	game.entered = true
	game.command({"type":"restore","id":"test","phase":"working","incident":"offered"})
	game.command({"type":"summon"})
	check(game.incident.guest == "mecho_bhoot","Courier physically present")
	game.command({"type":"incident","choice":"pay"})
	check(game.incident.coins.size() == 2,"Two coins")
	await wait_for(func():return game.incident.guest == "",2)
	game.command({"type":"washroom"})
	await wait_for(func():return game.room == "washroom",57)
	check(game.room == "washroom","Street to washroom, stopped in "+game.room+str(game.actors.nyara.position))
	game.change_room("upper_hall",true,"washroom")
	game.incident.visits = 2
	game.cycle.phase = "fighting"
	game.change_room("washroom",true,"upper_hall")
	check(game.incident.pending_witness,"A washroom encounter waits until the argument ends")
	game.cycle.phase = "returning"
	game.incident.tick(.016)
	check(game.incident.guest == "brahmadaitya" and game.incident.visits<=3,"Witness appears after the fight without waiting for officers to return")
	game.cycle.phase = "quiet"
	game.command({"type":"incident","choice":"report"})
	await wait_for(func():return game.incident.scene == "punishment",6)
	check(game.incident.scene == "punishment","Cutaway")
	for i in range(10):game.command({"type":"stroke","pixels":99})
	await physics_frame
	check(game.incident.force>.9,"Stroke increases torment")
	await wait_for(func():return game.incident.scene == "",19)
	check(game.room == "washroom" and not game.incident.stage and game.incident.state == "reported","Return to washroom")
	check(not game.incident.can_report(),"The same encounter is complete for this load")
	game.command({"type":"restore","id":"test","phase":"courtroom","incident":"reported"})
	game.incident.tick(.016)
	check(game.incident.guest == "brahmadaitya","A saved report can immediately reopen the encounter")
	game.command({"type":"incident","choice":"report"})
	await wait_for(func():return game.incident.scene == "punishment",6)
	check(game.incident.scene == "punishment","Saved report reaches the punishment cutaway")
	await wait_for(func():return game.incident.scene == "",19)
	game.change_room("terrace",true,"upper_hall")
	await physics_frame
	check(not game.incident.seen,"Tank conceals kiss")
	game.cycle.phase = "gathering"
	game.actors.nyara.position = Vector3(-1.73,0,-2.78)
	await physics_frame
	check(game.incident.scene == "kiss","Behind tank reveal works while the officers are gathering")
	game.cycle.phase = "quiet"
	await wait_for(func():return game.incident.scene == "caught",3)
	check(game.incident.scene == "caught" and game.incident.blushing[0].visible,"Caught and blushing")
	game.command({"type":"terrace_beat","index":0})
	game.command({"type":"terrace_beat","index":1})
	check(game.incident.terrace_index == 1,"Second rooftop reaction")
	await wait_for(func():return game.incident.scene == "",12)
	check(game.incident.scene == "caught","Dialog can continue past the old timeout")
	game.command({"type":"terrace_beat","index":4})
	check(game.incident.terrace_index == 4,"Final rooftop reaction")
	game.command({"type":"terrace_end"})
	await physics_frame
	check(game.incident.scene == "","Camera restored")
	print("INCIDENT_TEST ",errors)
	quit(0 if errors.is_empty() else 1)

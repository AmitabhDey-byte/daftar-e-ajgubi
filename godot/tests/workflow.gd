extends SceneTree

var bureau: Node
var failures: Array[String] = []

func check(value: bool,message: String) -> void:
	if not value:failures.append(message)

func until(predicate: Callable,seconds: float) -> bool:
	var deadline: float = bureau.clock+seconds
	while bureau.clock < deadline:
		await physics_frame
		if predicate.call():return true
	return false

func _initialize() -> void:
	call_deferred("run")

func run() -> void:
	Engine.time_scale = 18
	bureau = load("res://bureau.tscn").instantiate()
	root.add_child(bureau)
	await physics_frame
	bureau.entered = true
	bureau.command({"type":"letter","id":"test-physical-letter"})
	check(await until(func():return bureau.flow == "assembling" and bureau.arrived_sent,160),"Courier and all four officers must physically arrive")
	check(bureau.actors.byakoron.carrying,"The Director must receive the physical letter")
	check(not bureau.cycle.armed,"Chaos waits for the first work distribution")
	bureau.command({"type":"work_started"})
	check(bureau.cycle.next_start == 60.0 and bureau.cycle.clock<0.1,"Work distribution arms a one-minute timer")
	check(await until(func():return bureau.arrived("budho") and bureau.arrived("udo") and bureau.arrived("hijibijbij") and bureau.arrived("kakkeshwar"),140),"Officers must reach their required workplaces")
	for id: String in bureau.TEAM:check(bureau.actors[id].room == bureau.HOME[id],id+" workplace")
	check(await until(func():return bureau.cycle.phase == "fighting",65),"Scheduled comic fight")
	check(bureau.cycle.last_start >= 60.0 and bureau.cycle.last_start<60.5,"First fight begins at one minute")
	check(is_instance_valid(bureau.brawl.stage) and bureau.brawl.staff.size()==4,"All four officers are visible in the brawl")
	var start: Vector3 = bureau.brawl.staff.udo.position
	check(await until(func():return start.distance_to(bureau.brawl.staff.udo.position)>.2,3.0),"Udo lunges or staggers during the fight")
	for id: String in bureau.TEAM:check(bureau.actors[id].room == "main_hall",id+" reaches the argument")
	check(bureau.cycle.fight_duration >= 10 and bureau.cycle.fight_duration <= 20,"Fight lasts ten to twenty seconds")
	check(await until(func():return bureau.cycle.phase == "ghost",21),"Ghost interrupts the argument")
	check(bureau.actors.ghost.visible and is_instance_valid(bureau.brawl.ghost),"The ghost confronts the fighters")

	check(await until(func():return bureau.cycle.phase == "quiet",150),"Workers return after the ghost")
	for id: String in bureau.TEAM:check(bureau.actors[id].room == bureau.HOME[id],id+" returns home")
	var interval: float = bureau.cycle.next_start-bureau.cycle.last_start
	check(interval >= 180 and interval <= 240,"Next fight starts three to four minutes later")
	bureau.command({"type":"task","status":"completed","role":null})
	check(await until(func():return bureau.flow == "courtroom",150),"All characters must assemble before court")
	for id: String in bureau.TEAM+["old_man","byakoron","cat"]:check(bureau.arrived(id),id+" court arrival")
	check(bureau.brawl.stage == null,"Chaos cutaway ends before court")
	if failures.is_empty():print("PASS physical courier, telephone assembly, workplaces, court, timed chaos, ghost and return")
	else:
		for id: String in bureau.TEAM:print("DEBUG_WORKER ",id," ",bureau.actors[id].room," ",bureau.actors[id].position," target ",bureau.actors[id].target_room," ",bureau.actors[id].target," seat ",bureau.actors[id].seating_state," route ",bureau.actors[id].route)
		for message: String in failures:push_error(message)
	quit(0 if failures.is_empty() else 1)

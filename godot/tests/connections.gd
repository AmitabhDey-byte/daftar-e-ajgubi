extends SceneTree

var bureau: Node
var failures: Array[String] = []
func check(value: bool,message: String) -> void:
	if not value:failures.append(message)
func until(predicate: Callable,seconds: float) -> bool:
	var deadline: float = bureau.clock+seconds
	while bureau.clock<deadline:
		await physics_frame
		if predicate.call():return true
	return false
func _initialize() -> void:call_deferred("run")
func run() -> void:
	Engine.time_scale = 12
	bureau = load("res://bureau.tscn").instantiate()
	root.add_child(bureau)
	await physics_frame
	bureau.entered = true
	bureau.cycle.next_start = 10000
	check(bureau.room == "street" and not bureau.welcome_sent,"Nyara starts in Bhootnath Lane before the receptionist greeting")
	for from: String in bureau.rooms:
		for portal: Dictionary in bureau.rooms[from].portals:
			check(not bureau.doors.portal(portal.to,from).is_empty(),from+" reciprocal door to "+portal.to)
	check(not bureau.doors.opened("street","reception"),"Front door starts closed")
	bureau.walk_to("reception")
	check(await until(func():return bureau.room == "reception",40),"Nyara walks to and through the street front door")
	check(bureau.doors.opened("reception","street"),"The reciprocal front door stays open")
	bureau.walking_to = ""
	bureau.interact()
	check(not bureau.doors.opened("reception","street"),"The player can close the door after entering")
	await until(func():return not bureau.doors.passable("reception","street"),1)
	bureau.moving_keys = {"s":true}
	await until(func():return false,1.1)
	check(bureau.room == "reception","A closed door blocks walking through")
	bureau.moving_keys.clear()
	bureau.interact()
	bureau.moving_keys = {"s":true}
	check(await until(func():return bureau.room == "street",8),"Opening the door permits manual walking back outside")
	bureau.moving_keys.clear()
	for destination: String in ["corridor","directors_room","main_hall","accounting","archive","side_lane","tea_stall","reception"]:
		bureau.walk_to(destination)
		check(await until(func():return bureau.room == destination,100),"Physical door route to "+destination)
		if bureau.room != destination:print("STUCK ",JSON.stringify(bureau.snapshot()))
		if destination == "corridor":
			bureau.walking_to = ""
			bureau.actors.nyara.position = Vector3(-4.7,0,0.4)
			check(bureau.context() == "directory","Hall directory is interactive")
			bureau.interact()
			bureau.actors.nyara.position = Vector3(-4.7,0,2.2)
			check(bureau.context() == "hall_lamp","Hall lamp switch has its own prompt")
			bureau.interact()
			check(not bureau.hall_lamp_on and bureau.ceiling_practical.light_energy == 0,"Hall switch extinguishes the practical light")
			bureau.interact()
			check(bureau.hall_lamp_on,"Hall lamp can be relit")
	bureau.walking_to = ""
	bureau.actors.nyara.position = Vector3(0.45,0,0.75)
	check(bureau.context() == "telephone","Telephone uses a proximity prompt")
	bureau.interact()
	check(bureau.phone_state == "picked","Receiver is picked up")
	bureau.call_telephone("budho","How is the research going?")
	check(bureau.phone_state == "ringing","The selected extension rings")
	check(await until(func():return bureau.phone_state == "connected",3),"The telephone connects")
	check(bureau.phone_callee == "budho","The selected officer answers")
	bureau.hang_up()
	check(bureau.phone_state == "idle","Hanging up releases the line")
	if failures.is_empty():print("PASS street start, reciprocal doors, closed-door collision, all physical hall routes and telephone lifecycle")
	else:
		for message: String in failures:push_error(message)
	quit(0 if failures.is_empty() else 1)

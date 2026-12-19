extends RefCounted
class_name BureauSeating

var seats := {
	"lane_bench":{"room":"side_lane","at":Vector3(1.0,0,-1.4),"height":0.68,"yaw":0.0,"label":"the lane bench"},
	"lane_bench_guest":{"room":"side_lane","at":Vector3(2.1,0,-1.4),"height":0.68,"yaw":0.0,"label":"the lane bench"},
	"reception_left":{"room":"reception","at":Vector3(-4.2,0,0.75),"height":0.80,"yaw":0.0,"label":"the waiting chair"},
	"reception_right":{"room":"reception","at":Vector3(3.0,0,0.75),"height":0.80,"yaw":0.0,"label":"the waiting chair"},
	"tea_bench":{"room":"tea_stall","at":Vector3(3.35,0,0.25),"height":0.57,"yaw":0.0,"label":"the tea bench"},
	"terrace_bench":{"room":"terrace","at":Vector3(-1.6,0,1.3),"height":0.68,"yaw":0.0,"label":"the terrace bench"},
	"udo_desk":{"room":"main_hall","at":Vector3(0,0,0.85),"height":0.80,"yaw":PI,"approach":Vector3(-0.7,0,1.1),"label":"Udo’s desk chair"},
	"kakk_desk":{"room":"accounting","at":Vector3(0.35,0,1.35),"height":0.80,"yaw":PI,"approach":Vector3(1.05,0,1.55),"label":"the accountant’s chair"},
}
var owners: Dictionary = {}
func approach(id: String) -> Vector3:return seats[id].get("approach",seats[id].at+Vector3(0,0,0.72).rotated(Vector3.UP,seats[id].yaw))
func available(id: String,actor: String = "") -> bool:return owners.get(id,actor) == actor
func request(actor: BureauActor,id: String,now: float,activity: String = "sit") -> bool:
	if not seats.has(id) or not available(id,actor.identity) or actor.room != seats[id].room:return false
	if actor.seat_id != "":return actor.seat_id == id
	owners[id] = actor.identity
	actor.seat_id = id
	actor.seating_state = "approaching"
	actor.seated_action = activity
	actor.target_room = seats[id].room
	actor.target = approach(id)
	actor.route.clear()
	actor.last_repath = -1
	return true
func stand(actor: BureauActor,now: float) -> void:
	if actor.seat_id == "":return
	if actor.seating_state == "approaching":release(actor);return
	if actor.seating_state == "standing_up":return
	actor.seating_state = "standing_up"
	actor.seat_until = now+0.85
	actor.seat_origin = actor.position
	actor.play("stand_up")
	if actor.animator:actor.animator.speed_scale = 2.3
func release(actor: BureauActor) -> void:
	owners.erase(actor.seat_id)
	actor.seat_id = ""
	actor.seating_state = ""
	actor.model.position.y = 0
	actor.route.clear()
func tick(delta: float,now: float,actors: Dictionary) -> void:
	for actor: BureauActor in actors.values():
		if actor.seat_id == "":continue
		var seat: Dictionary = seats[actor.seat_id]
		var height: float = {"nyara":2.17,"old_man":1.52,"udo":2.35,"kakkeshwar":2.35,"hijibijbij":2.35,"visitor":1.92,"peon":2.05}.get(actor.identity,2.1)
		var offset: float = seat.height+0.08-(height*0.4-0.23)
		if actor.seating_state == "approaching":
			if Vector2(actor.position.x,actor.position.z).distance_to(Vector2(actor.target.x,actor.target.z))<0.27:
				actor.seating_state = "sitting_down"
				actor.seat_until = now+0.95
				actor.seat_origin = actor.position
				actor.velocity = Vector3.ZERO
				actor.play("sit_down")
				if actor.animator:actor.animator.speed_scale = 2.1
		elif actor.seating_state == "sitting_down":
			var t := clampf(1-(actor.seat_until-now)/0.95,0,1)
			actor.position = actor.seat_origin.lerp(seat.at,t)
			actor.rotation.y = seat.yaw
			actor.model.position.y = offset*t
			if now>=actor.seat_until:actor.seating_state = "seated"
		elif actor.seating_state == "seated":
			actor.position = seat.at
			actor.rotation.y = seat.yaw
			actor.model.position.y = offset
			actor.play(actor.seated_action)
		elif actor.seating_state == "standing_up":
			var t := clampf(1-(actor.seat_until-now)/0.85,0,1)
			actor.position = actor.seat_origin.lerp(approach(actor.seat_id),t)
			actor.model.position.y = offset*(1-t)
			if now>=actor.seat_until:release(actor)

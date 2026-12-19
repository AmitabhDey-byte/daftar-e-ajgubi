extends RefCounted
class_name BureauLife

var bureau: Node
var states: Dictionary = {}
var routes := {
	"udo":[["main_hall",Vector3(0,0,0.85),"type",18,"udo_desk"],["main_hall",Vector3(2.4,0,1.5),"read",6,""],["main_hall",Vector3(-2.6,0,1.4),"sort",6,""]],
	"kakkeshwar":[["accounting",Vector3(0.35,0,1.35),"write",18,"kakk_desk"],["accounting",Vector3(-3.1,0,-1.7),"search",6,""],["archive",Vector3(2.6,0,1.4),"read",7,""]],
	"hijibijbij":[["side_lane",Vector3(-1.5,0,0.65),"sort",13,""],["side_lane",Vector3(1.55,0,-0.6),"read",12,"lane_bench"],["side_lane",Vector3(3.3,0,1.4),"shrug",5,""]],
	"budho":[["street",Vector3(1.5,0,-0.25),"read",16,""],["street",Vector3(7.0,0,5.3),"search",7,""],["street",Vector3(-6,0,5.0),"read",6,""]],
	"peon":[["corridor",Vector3(-2.5,0,1.3),"idle",2,""],["corridor",Vector3(2.5,0,1.4),"read",3,""],["reception",Vector3(-4.2,0,1.5),"sit",12,"reception_left"]],
	"visitor":[["corridor",Vector3(-2.9,0,-1.8),"confused",3,""],["corridor",Vector3(1.8,0,2.0),"idle",2,""],["corridor",Vector3(-2.0,0,2.3),"read",4,""]],
	"clerk":[["corridor",Vector3(2.8,0,0.7),"read",3,""],["corridor",Vector3(-3.5,0,1.5),"idle",2,""],["corridor",Vector3(0.0,0,-2.0),"sort",4,""]],
	"archivist":[["archive",Vector3(-2.2,0,1.0),"read",12,""],["archive",Vector3(-2.6,0,-0.9),"search",7,""],["archive",Vector3(0.0,0,1.0),"write",10,""]],
	"archive_assistant":[["archive",Vector3(1.1,0,1.0),"sort",10,""],["archive",Vector3(2.4,0,-0.8),"search",6,""],["archive",Vector3(2.8,0,1.8),"read",8,""]],
	"brahmadaitya":[["corridor",Vector3(-2.5,0,-0.8),"read",10,""],["corridor",Vector3(2.0,0,1.5),"idle",7,""],["archive",Vector3(-2.4,0,1.6),"read",12,""]],
	"mecho_bhoot":[["corridor",Vector3(1.5,0,2.3),"idle",8,""],["corridor",Vector3(-2.8,0,1.8),"search",8,""],["side_lane",Vector3(-2.5,0,1.3),"laugh",9,""],["tea_stall",Vector3(1.8,0,1.8),"read",7,""]],
}
func _init(world: Node) -> void:bureau = world
func tick(now: float) -> void:
	for id: String in routes:
		if bureau.incident.owns(id):continue
		var actor: BureauActor = bureau.actors[id]
		if id in bureau.TEAM and (bureau.flow not in ["waiting","working"] or bureau.cycle.phase != "quiet" or bureau.settling_team):
			states.erase(id)
			actor.ambient_action = ""
			continue
		if actor.busy_until>now:continue
		if not states.has(id):
			states[id] = {"index":0,"waiting":false,"until":0.0}
			var first: Array = routes[id][0]
			bureau.destination(id,first[0],first[1])
		var state: Dictionary = states[id]
		var step: Array = routes[id][state.index]
		if not state.waiting:
			if not bureau.arrived(id):continue
			state.waiting = true
			state.until = now+step[3]
			actor.ambient_action = step[2]
			if step[4] != "":bureau.seats.request(actor,step[4],now,step[2])
		elif now>=state.until:
			state.index = (state.index+1)%routes[id].size()
			state.waiting = false
			var next: Array = routes[id][state.index]
			bureau.destination(id,next[0],next[1])

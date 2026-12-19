extends RefCounted
class_name BureauNavigation

var rooms: Dictionary
var grids: Dictionary = {}
var origins: Dictionary = {}
var sizes: Dictionary = {}
const CELL := 0.32
const ORIGIN := Vector2(-5.12,-3.2)

func _init(data: Dictionary) -> void:
	rooms = data
	for room: String in rooms:
		var grid := AStarGrid2D.new()
		var bounds: Array = rooms[room].get("walk_bounds",[-5.12,5.12,-3.2,3.2])
		var size := Vector2i(ceili((bounds[1]-bounds[0])/CELL)+1,ceili((bounds[3]-bounds[2])/CELL)+1)
		var origin := Vector2(bounds[0],bounds[2])
		origins[room] = origin
		sizes[room] = size
		grid.region = Rect2i(Vector2i.ZERO,size)
		grid.cell_size = Vector2(CELL,CELL)
		grid.offset = origin
		grid.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
		grid.update()
		for x in range(size.x):
			for y in range(size.y):
				var at := Vector3(origin.x+x*CELL,0,origin.y+y*CELL)
				var stairs: bool = room == "corridor" and at.x>3.02 and at.x<5.48 and at.z<1.55
				grid.set_point_solid(Vector2i(x,y),stairs or not walkable(room,at))
		grids[room] = grid

func walkable(room: String,point: Vector3) -> bool:
	var in_doorway := false
	for portal: Dictionary in rooms[room].get("portals",[]):
		var inward := Vector3(0,0,1).rotated(Vector3.UP,portal.yaw)
		var offset := point-Vector3(portal.at[0],0,portal.at[1])
		if offset.dot(inward)>-0.48 and offset.dot(inward)<1.0 and absf(offset.dot(inward.cross(Vector3.UP)))<float(portal.get("width",1.5))*0.5-0.16:in_doorway = true
	var bounds: Array = rooms[room].get("walk_bounds",[-5.15,5.15,-3.3,3.4])
	if not in_doorway and (point.x < bounds[0] or point.x > bounds[1] or point.z < bounds[2] or point.z > bounds[3]):return false
	for rect: Array in rooms[room].blocked:
		if point.x > rect[0]-0.10 and point.x < rect[1]+0.10 and point.z > rect[2]-0.10 and point.z < rect[3]+0.10:
			return false
	return true

func clear(room: String,from: Vector3,to: Vector3) -> bool:
	var count := maxi(1,ceili(from.distance_to(to)/0.11))
	for i in range(1,count+1):
		if not walkable(room,from.lerp(to,float(i)/count)):
			return false
	return true

func nearest(room: String,point: Vector3) -> Vector2i:
	var best := Vector2i.ZERO
	var gap := INF
	var grid: AStarGrid2D = grids[room]
	var size: Vector2i = sizes[room]
	var origin: Vector2 = origins[room]
	var centre := Vector2i(clampi(roundi((point.x-origin.x)/CELL),0,size.x-1),clampi(roundi((point.z-origin.y)/CELL),0,size.y-1))
	for radius in range(maxi(size.x,size.y)):
		for x in range(maxi(0,centre.x-radius),mini(size.x,centre.x+radius+1)):
			for y in range(maxi(0,centre.y-radius),mini(size.y,centre.y+radius+1)):
				if radius>0 and absi(x-centre.x)!=radius and absi(y-centre.y)!=radius:continue
				var id := Vector2i(x,y)
				if grid.is_point_solid(id):continue
				var candidate: Vector2 = grid.get_point_position(id)
				var score := candidate.distance_squared_to(Vector2(point.x,point.z))
				if score < gap:best = id;gap = score
		if gap<INF:break
	return best

func path(room: String,from: Vector3,to: Vector3) -> Array[Vector3]:
	if clear(room,from,to):return [to]
	var grid: AStarGrid2D = grids[room]
	var points: PackedVector2Array = grid.get_point_path(nearest(room,from),nearest(room,to))
	var result: Array[Vector3] = []
	for point: Vector2 in points:result.append(Vector3(point.x,0,point.y))
	if not result.is_empty() and clear(room,result[-1],to):result.append(to)
	return result

func step(room: String,from: Vector3,movement: Vector3) -> Vector3:
	var to := from+movement
	if clear(room,from,to):return to
	to = from+Vector3(movement.x,0,0)
	if clear(room,from,to):return to
	to = from+Vector3(0,0,movement.z)
	return to if clear(room,from,to) else from

func next_room(from: String,to: String) -> String:
	var queue: Array = [[from,[]]]
	var seen: Dictionary = {from:true}
	while not queue.is_empty():
		var current: Array = queue.pop_front()
		if current[0] == to:return current[1][0] if not current[1].is_empty() else to
		for exit: String in rooms[current[0]].exits:
			if not seen.has(exit):
				seen[exit] = true
				queue.append([exit,current[1]+[exit]])
	return from

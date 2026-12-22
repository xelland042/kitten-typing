-- Tells the kitten what your hands are doing. Runs inside Hyprland, which is
-- the only place that sees every key on Wayland without root or the input group.
--
-- Events go out on Hyprland's event socket, which every program you run can
-- read. So by default they say which hand typed, never which key: the lock
-- screen and sudo prompts come through here too, and Hyprland does not say so.
--
-- true makes the paws land on the real keys, and puts everything you type,
-- passwords included, on that socket.
local EXACT_KEYS = false

-- Windows that ask for passwords: the kitten shuts its eyes, and hears only that a key went down.
local SECRET = { "pinentry", "polkit", "1password", "bitwarden", "keepass", "seahorse" }

local SPACE = 65
local LEFT = {}
for _, code in ipairs({ 9, 49, 10, 11, 12, 13, 14, 15, 23, 24, 25, 26, 27, 28, 66, 38, 39, 40, 41, 42, 50, 52, 53, 54, 55, 56, 37, 133, 64 }) do
  LEFT[code] = true
end

local function tell(what)
  hl.dispatch(hl.dsp.event("kitten:" .. what))
end

local function is_secret(name)
  name = (name or ""):lower()
  for _, word in ipairs(SECRET) do
    if name:find(word, 1, true) then return true end
  end
  return false
end

local prompts = 0
hl.on("layer.opened", function(layer)
  if layer and is_secret(layer.namespace) then prompts = prompts + 1 end
end)
hl.on("layer.closed", function(layer)
  if layer and is_secret(layer.namespace) then prompts = math.max(0, prompts - 1) end
end)

hl.on("input.keyboard.key", function(code, _, state)
  if state ~= 1 then return end
  local window = hl.get_active_window()
  if prompts > 0 or (window and is_secret(window.class)) then
    tell("shut")
  elseif EXACT_KEYS then
    tell("key:" .. code)
  else
    tell("key:" .. (code == SPACE and "S" or LEFT[code] and "L" or "R"))
  end
end)

-- Hyprland has no event for the pointer moving, so look: often while it moves,
-- rarely while it rests.
local last
local watch
watch = hl.timer(function()
  local pos = hl.get_cursor_pos()
  if not pos then return end
  local moved = last and (math.abs(pos.x - last.x) > 1 or math.abs(pos.y - last.y) > 1)
  if moved then tell(string.format("move:%d,%d", math.floor(pos.x), math.floor(pos.y))) end
  if moved or not last then last = { x = pos.x, y = pos.y } end
  watch:set_timeout(moved and 50 or 200)
end, { timeout = 200, type = "repeat" })

for button, side in pairs({ ["mouse:272"] = "L", ["mouse:273"] = "R" }) do
  hl.bind(button, function() tell("click:" .. side) end, { non_consuming = true })
end

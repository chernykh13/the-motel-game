extends CanvasLayer
var game: Node
var info: Label
var toast_label: Label
var toast_time:=0.0
var inventory_panel: PanelContainer
var inventory_info: Label
var pause_overlay: ColorRect
var tutorial_panel: PanelContainer
var tutorial_info: Label
var quality_option: OptionButton
func _ready() -> void:
    process_mode = Node.PROCESS_MODE_ALWAYS
    var panel=PanelContainer.new()
    panel.position=Vector2(22,20)
    panel.custom_minimum_size=Vector2(340,122)
    var style=StyleBoxFlat.new()
    style.bg_color=Color(0.1,0.14,0.11,0.86)
    style.border_color=Color(0.73,0.66,0.45,0.7)
    style.set_border_width_all(1)
    style.set_corner_radius_all(12)
    style.content_margin_left=16
    style.content_margin_right=16
    style.content_margin_top=10
    style.content_margin_bottom=10
    panel.add_theme_stylebox_override("panel",style)
    add_child(panel)
    info=Label.new()
    info.add_theme_font_size_override("font_size",17)
    info.add_theme_color_override("font_color",Color(0.96,0.91,0.76))
    panel.add_child(info)
    var help=Label.new()
    help.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
    help.position=Vector2(22,-42)
    help.text="WASD — идти   Shift — бег   Мышь — осмотр   ЛКМ — действие   E — рынок   1–5 — инструменты   F5 — сохранить"
    help.add_theme_font_size_override("font_size",14)
    help.add_theme_color_override("font_color",Color(1,1,1,0.9))
    add_child(help)
    var cross=Label.new()
    cross.text="·"
    cross.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
    cross.position=Vector2(-5,-18)
    cross.add_theme_font_size_override("font_size",36)
    add_child(cross)
    toast_label=Label.new()
    toast_label.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
    toast_label.position=Vector2(-180,-86)
    toast_label.custom_minimum_size=Vector2(360,42)
    toast_label.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
    toast_label.add_theme_font_size_override("font_size",18)
    toast_label.add_theme_color_override("font_color",Color(1,0.92,0.72))
    add_child(toast_label)
    _build_inventory()
    _build_tutorial()
    _build_pause()
    refresh()
func _process(delta: float) -> void:
    if toast_time>0:
        toast_time-=delta
        if toast_time<=0: toast_label.text=""
func refresh() -> void:
    if not info or not game: return
    var names={"hoe":"Мотыга","seed":"Семена","water":"Лейка","harvest":"Сбор","mower":"Косилка"}
    info.text="LITTLE FARM    ДЕНЬ %d\n" % game.day_number
    info.text+="$%d    Семена: %d\n" % [game.money,game.inventory.seeds]
    info.text+="Морковь: %d   Томаты: %d   Тыквы: %d\n" % [game.inventory.carrot,game.inventory.tomato,game.inventory.pumpkin]
    info.text+="Клубника: %d   Яйца: %d\n" % [game.inventory.strawberry,game.inventory.eggs]
    info.text+="Молоко: %d   Шерсть: %d\n" % [game.inventory.milk,game.inventory.wool]
    info.text+="Инструмент: %s · ур. %d   %s" % [names.get(game.selected_tool,game.selected_tool),game.tool_levels.get(game.selected_tool,1),("ДОЖДЬ" if game.is_raining else "ЯСНО")]
    info.text+="Участок: %s   Теплица: %s" % [("расширен" if game.land_expanded else "стартовый"),("есть" if game.greenhouse_unlocked else "нет")]
    if quality_option and game: quality_option.select(game.quality_level)
    if inventory_info:
        inventory_info.text = "РЕСУРСЫ И ИНСТРУМЕНТЫ\n\nМорковь: %d\nТоматы: %d\nТыквы: %d\nКлубника: %d\nЯйца: %d\nМолоко: %d\nШерсть: %d\nСемена: %d\nСкошенная трава: %d\n\nМотыга: ур. %d\nСемена: ур. %d\nЛейка: ур. %d\nСбор: ур. %d\nКосилка: ур. %d" % [game.inventory.carrot,game.inventory.tomato,game.inventory.pumpkin,game.inventory.strawberry,game.inventory.corn,game.inventory.wheat,game.inventory.eggs,game.inventory.milk,game.inventory.wool,game.inventory.seeds,game.inventory.grass,game.tool_levels.hoe,game.tool_levels.seed,game.tool_levels.water,game.tool_levels.harvest,game.tool_levels.mower]
func _build_inventory() -> void:
    inventory_panel = PanelContainer.new()
    inventory_panel.position = Vector2(930,20)
    inventory_panel.custom_minimum_size = Vector2(320,390)
    inventory_panel.visible = false
    var style := StyleBoxFlat.new()
    style.bg_color = Color(0.10,0.14,0.11,0.91)
    style.border_color = Color(0.73,0.66,0.45,0.8)
    style.set_border_width_all(1)
    style.set_corner_radius_all(12)
    style.content_margin_left = 18
    style.content_margin_right = 18
    style.content_margin_top = 16
    style.content_margin_bottom = 16
    inventory_panel.add_theme_stylebox_override("panel",style)
    inventory_info = Label.new()
    inventory_info.add_theme_font_size_override("font_size",16)
    inventory_info.add_theme_color_override("font_color",Color(0.96,0.91,0.76))
    inventory_panel.add_child(inventory_info)
    add_child(inventory_panel)

func _build_pause() -> void:
    pause_overlay = ColorRect.new()
    pause_overlay.color = Color(0.025,0.04,0.03,0.76)
    pause_overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    pause_overlay.mouse_filter = Control.MOUSE_FILTER_STOP
    pause_overlay.visible = false
    add_child(pause_overlay)
    var panel := PanelContainer.new()
    panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
    panel.position = Vector2(-190,-215)
    panel.custom_minimum_size = Vector2(380,430)
    var style := StyleBoxFlat.new()
    style.bg_color = Color(0.12,0.16,0.13,0.98)
    style.border_color = Color(0.78,0.68,0.45,0.9)
    style.set_border_width_all(1)
    style.set_corner_radius_all(16)
    style.content_margin_left = 28
    style.content_margin_right = 28
    style.content_margin_top = 24
    style.content_margin_bottom = 24
    panel.add_theme_stylebox_override("panel",style)
    pause_overlay.add_child(panel)
    var column := VBoxContainer.new()
    column.add_theme_constant_override("separation",14)
    panel.add_child(column)
    var title := Label.new()
    title.text = "LITTLE FARM"
    title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    title.add_theme_font_size_override("font_size",30)
    title.add_theme_color_override("font_color",Color(0.96,0.88,0.68))
    column.add_child(title)
    var subtitle := Label.new()
    subtitle.text = "ПАУЗА"
    subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    subtitle.add_theme_font_size_override("font_size",15)
    subtitle.add_theme_color_override("font_color",Color(0.72,0.78,0.67))
    column.add_child(subtitle)
    var quality_title := Label.new()
    quality_title.text = "Качество графики"
    quality_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    quality_title.add_theme_color_override("font_color",Color(0.86,0.88,0.78))
    column.add_child(quality_title)
    quality_option = OptionButton.new()
    quality_option.add_item("Низкое · для слабых ноутбуков",0)
    quality_option.add_item("Среднее",1)
    quality_option.add_item("Высокое",2)
    quality_option.select(1)
    quality_option.item_selected.connect(_on_quality_selected)
    column.add_child(quality_option)
    var resume := Button.new()
    resume.text = "Продолжить"
    resume.custom_minimum_size = Vector2(280,44)
    resume.pressed.connect(_resume_game)
    column.add_child(resume)
    var save := Button.new()
    save.text = "Сохранить игру"
    save.custom_minimum_size = Vector2(280,44)
    save.pressed.connect(_save_game)
    column.add_child(save)
    var exit := Button.new()
    exit.text = "Выйти из игры"
    exit.custom_minimum_size = Vector2(280,44)
    exit.pressed.connect(_exit_game)
    column.add_child(exit)

func toggle_inventory() -> void:
    if inventory_panel:
        inventory_panel.visible = not inventory_panel.visible

func show_pause(value: bool) -> void:
    if pause_overlay: pause_overlay.visible = value
    if value and inventory_panel: inventory_panel.visible = false

func _resume_game() -> void:
    if game: game.set_paused(false)

func _save_game() -> void:
    if game:
        game.save_game()
        toast("Сохранение записано")

func _exit_game() -> void:
    if game: game.exit_game()

func _build_tutorial() -> void:
    tutorial_panel = PanelContainer.new()
    tutorial_panel.position = Vector2(920,520)
    tutorial_panel.custom_minimum_size = Vector2(335,150)
    var style := StyleBoxFlat.new()
    style.bg_color = Color(0.10,0.14,0.11,0.9)
    style.border_color = Color(0.73,0.66,0.45,0.75)
    style.set_border_width_all(1)
    style.set_corner_radius_all(12)
    style.content_margin_left = 16
    style.content_margin_right = 16
    style.content_margin_top = 12
    style.content_margin_bottom = 12
    tutorial_panel.add_theme_stylebox_override("panel",style)
    tutorial_info = Label.new()
    tutorial_info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    tutorial_info.add_theme_font_size_override("font_size",15)
    tutorial_info.add_theme_color_override("font_color",Color(0.96,0.91,0.76))
    tutorial_panel.add_child(tutorial_info)
    add_child(tutorial_panel)

func set_tutorial(message: String) -> void:
    if tutorial_info: tutorial_info.text = message

func _on_quality_selected(index: int) -> void:
    if game: game.set_quality(index)

func toast(message: String) -> void:
    toast_label.text=message
    toast_time=2.4

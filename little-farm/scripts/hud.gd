extends CanvasLayer

var game: Node
var info: Label
var toast_label: Label
var toast_time := 0.0
var inventory_panel: PanelContainer
var inventory_info: Label
var pause_overlay: ColorRect
var tutorial_panel: PanelContainer
var tutorial_info: Label
var quality_option: OptionButton
var market_panel: PanelContainer
var market_status: Label
var market_buttons: Dictionary = {}
var main_menu: ColorRect
var tutorial_completed := false
var toast_tween: Tween

func _ready() -> void:
    process_mode = Node.PROCESS_MODE_ALWAYS
    var panel := PanelContainer.new()
    panel.position = Vector2(22,18)
    panel.custom_minimum_size = Vector2(420,198)
    var style := _panel_style(Color(0.10,0.14,0.11,0.88),Color(0.73,0.66,0.45,0.75),14)
    panel.add_theme_stylebox_override("panel",style)
    add_child(panel)
    info = Label.new()
    info.add_theme_font_size_override("font_size",14)
    info.add_theme_color_override("font_color",Color(0.96,0.91,0.76))
    info.add_theme_constant_override("line_spacing",2)
    panel.add_child(info)

    var help := Label.new()
    help.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
    help.position = Vector2(22,-42)
    help.text = "WASD — движение   Shift — бег   Мышь — осмотр   ЛКМ — инструмент   E — взаимодействие   1–5 — инструменты   Tab — инвентарь"
    help.add_theme_font_size_override("font_size",13)
    help.add_theme_color_override("font_color",Color(1,1,1,0.92))
    help.autowrap_mode = TextServer.AUTOWRAP_OFF
    add_child(help)

    var cross := Label.new()
    cross.text = "·"
    cross.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
    cross.position = Vector2(-5,-18)
    cross.add_theme_font_size_override("font_size",36)
    cross.add_theme_color_override("font_color",Color(1,0.97,0.86,0.9))
    add_child(cross)

    toast_label = Label.new()
    toast_label.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
    toast_label.position = Vector2(-210,-82)
    toast_label.custom_minimum_size = Vector2(420,42)
    toast_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    toast_label.add_theme_font_size_override("font_size",17)
    toast_label.add_theme_color_override("font_color",Color(1,0.92,0.72))
    add_child(toast_label)

    _build_inventory()
    _build_tutorial()
    _build_pause()
    _build_market()
    _build_main_menu()
    refresh()

func _panel_style(background: Color, border: Color, radius: int = 12) -> StyleBoxFlat:
    var style := StyleBoxFlat.new()
    style.bg_color = background
    style.border_color = border
    style.set_border_width_all(1)
    style.set_corner_radius_all(radius)
    style.content_margin_left = 16
    style.content_margin_right = 16
    style.content_margin_top = 12
    style.content_margin_bottom = 12
    return style

func _process(delta: float) -> void:
    if toast_time > 0.0:
        toast_time -= delta
        if toast_time <= 0.0 and toast_label:
            toast_label.text = ""

func refresh() -> void:
    if not info or not game:
        return
    var names := {"hoe":"Мотыга","seed":"Семена","water":"Лейка","harvest":"Сбор","mower":"Косилка"}
    info.text = "LITTLE FARM     ДЕНЬ %d     %s\n" % [game.day_number,("ДОЖДЬ" if game.is_raining else "ЯСНО")]
    info.text += "Баланс: $%d     Семена: %d     Трава: %d\n" % [game.money,game.inventory.seeds,game.inventory.grass]
    info.text += "Морковь: %d   Томаты: %d   Тыквы: %d\n" % [game.inventory.carrot,game.inventory.tomato,game.inventory.pumpkin]
    info.text += "Клубника: %d   Кукуруза: %d   Пшеница: %d\n" % [game.inventory.strawberry,game.inventory.corn,game.inventory.wheat]
    info.text += "Яйца: %d   Молоко: %d   Шерсть: %d\n" % [game.inventory.eggs,game.inventory.milk,game.inventory.wool]
    info.text += "Инструмент: %s · ур. %d\n" % [names.get(game.selected_tool,game.selected_tool),game.tool_levels.get(game.selected_tool,1)]
    info.text += "Участок: %s     Теплица: %s" % [("расширен" if game.land_expanded else "стартовый"),("есть" if game.greenhouse_unlocked else "нет")]
    if quality_option:
        quality_option.select(game.quality_level)
    if inventory_info:
        inventory_info.text = "РЕСУРСЫ И ИНСТРУМЕНТЫ\n\nМорковь: %d\nТоматы: %d\nТыквы: %d\nКлубника: %d\nКукуруза: %d\nПшеница: %d\nЯйца: %d\nМолоко: %d\nШерсть: %d\nСемена: %d\nСкошенная трава: %d\n\nМотыга: ур. %d\nСемена: ур. %d\nЛейка: ур. %d\nСбор: ур. %d\nКосилка: ур. %d" % [
            game.inventory.carrot,game.inventory.tomato,game.inventory.pumpkin,game.inventory.strawberry,
            game.inventory.corn,game.inventory.wheat,game.inventory.eggs,game.inventory.milk,game.inventory.wool,
            game.inventory.seeds,game.inventory.grass,game.tool_levels.hoe,game.tool_levels.seed,
            game.tool_levels.water,game.tool_levels.harvest,game.tool_levels.mower
        ]
    if market_panel and market_panel.visible:
        refresh_market()

func _build_inventory() -> void:
    inventory_panel = PanelContainer.new()
    inventory_panel.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
    inventory_panel.position = Vector2(-338,20)
    inventory_panel.custom_minimum_size = Vector2(318,420)
    inventory_panel.visible = false
    inventory_panel.add_theme_stylebox_override("panel",_panel_style(Color(0.10,0.14,0.11,0.93),Color(0.73,0.66,0.45,0.8)))
    inventory_info = Label.new()
    inventory_info.add_theme_font_size_override("font_size",14)
    inventory_info.add_theme_color_override("font_color",Color(0.96,0.91,0.76))
    inventory_panel.add_child(inventory_info)
    add_child(inventory_panel)

func _build_tutorial() -> void:
    tutorial_panel = PanelContainer.new()
    tutorial_panel.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
    tutorial_panel.position = Vector2(-360,-184)
    tutorial_panel.custom_minimum_size = Vector2(338,154)
    tutorial_panel.add_theme_stylebox_override("panel",_panel_style(Color(0.10,0.14,0.11,0.91),Color(0.73,0.66,0.45,0.78)))
    var tutorial_column := VBoxContainer.new()
    tutorial_column.add_theme_constant_override("separation",7)
    tutorial_panel.add_child(tutorial_column)
    var tutorial_heading := Label.new()
    tutorial_heading.text = "ПУТЕВОДИТЕЛЬ"
    tutorial_heading.add_theme_font_size_override("font_size",11)
    tutorial_heading.add_theme_color_override("font_color",Color(0.77,0.82,0.65))
    tutorial_column.add_child(tutorial_heading)
    tutorial_info = Label.new()
    tutorial_info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    tutorial_info.add_theme_font_size_override("font_size",14)
    tutorial_info.add_theme_color_override("font_color",Color(0.96,0.91,0.76))
    tutorial_column.add_child(tutorial_info)
    var hide_tutorial := Button.new()
    hide_tutorial.text = "Скрыть подсказки"
    hide_tutorial.custom_minimum_size.y = 30
    hide_tutorial.pressed.connect(func(): tutorial_panel.visible = false)
    _style_button(hide_tutorial)
    tutorial_column.add_child(hide_tutorial)
    add_child(tutorial_panel)

func _build_pause() -> void:
    pause_overlay = ColorRect.new()
    pause_overlay.color = Color(0.025,0.04,0.03,0.78)
    pause_overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    pause_overlay.mouse_filter = Control.MOUSE_FILTER_STOP
    pause_overlay.visible = false
    add_child(pause_overlay)
    var panel := PanelContainer.new()
    panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
    panel.position = Vector2(-190,-215)
    panel.custom_minimum_size = Vector2(380,430)
    panel.add_theme_stylebox_override("panel",_panel_style(Color(0.12,0.16,0.13,0.99),Color(0.78,0.68,0.45,0.9),16))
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
    quality_option.item_selected.connect(_on_quality_selected)
    column.add_child(quality_option)
    var resume := Button.new()
    resume.text = "Продолжить"
    resume.custom_minimum_size = Vector2(280,44)
    resume.pressed.connect(_resume_game)
    _style_button(resume)
    column.add_child(resume)
    var save := Button.new()
    save.text = "Сохранить игру"
    save.custom_minimum_size = Vector2(280,44)
    save.pressed.connect(_save_game)
    _style_button(save)
    column.add_child(save)
    var exit := Button.new()
    exit.text = "Выйти из игры"
    exit.custom_minimum_size = Vector2(280,44)
    exit.pressed.connect(_exit_game)
    _style_button(exit)
    column.add_child(exit)

func _build_market() -> void:
    market_panel = PanelContainer.new()
    market_panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
    market_panel.position = Vector2(-230,-250)
    market_panel.custom_minimum_size = Vector2(460,500)
    market_panel.visible = false
    market_panel.add_theme_stylebox_override("panel",_panel_style(Color(0.11,0.15,0.12,0.98),Color(0.82,0.71,0.46,0.95),16))
    add_child(market_panel)
    var column := VBoxContainer.new()
    column.add_theme_constant_override("separation",10)
    market_panel.add_child(column)
    var title := Label.new()
    title.text = "ФЕРМЕРСКИЙ РЫНОК"
    title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    title.add_theme_font_size_override("font_size",24)
    title.add_theme_color_override("font_color",Color(0.96,0.88,0.68))
    column.add_child(title)
    market_status = Label.new()
    market_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    market_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    market_status.add_theme_font_size_override("font_size",14)
    market_status.add_theme_color_override("font_color",Color(0.86,0.88,0.78))
    column.add_child(market_status)
    market_buttons.sell = _add_market_button(column,"Продать всю продукцию",Callable(self,"_market_sell"))
    market_buttons.seeds = _add_market_button(column,"Купить 5 семян · $6",Callable(self,"_market_seeds"))
    market_buttons.upgrade = _add_market_button(column,"Улучшить выбранный инструмент · $30",Callable(self,"_market_upgrade"))
    market_buttons.expand = _add_market_button(column,"Открыть новый участок · $100",Callable(self,"_market_expand"))
    market_buttons.greenhouse = _add_market_button(column,"Построить теплицу · $180",Callable(self,"_market_greenhouse"))
    var close := Button.new()
    close.text = "Закрыть"
    close.custom_minimum_size = Vector2(380,40)
    close.pressed.connect(_close_market)
    _style_button(close)
    column.add_child(close)

func _add_market_button(parent: VBoxContainer, caption: String, callback: Callable) -> Button:
    var button := Button.new()
    button.text = caption
    button.custom_minimum_size = Vector2(380,42)
    button.pressed.connect(callback)
    _style_button(button)
    parent.add_child(button)
    return button

func refresh_market() -> void:
    if not market_status or not game:
        return
    var goods_value := int(game.inventory.carrot)*8 + int(game.inventory.tomato)*12 + int(game.inventory.pumpkin)*20 + int(game.inventory.strawberry)*14 + int(game.inventory.corn)*10 + int(game.inventory.wheat)*6 + int(game.inventory.eggs)*5 + int(game.inventory.milk)*15 + int(game.inventory.wool)*12
    market_status.text = "Баланс: $%d   ·   Стоимость запасов: $%d\nУлучшение: %s · уровень %d/5" % [
        game.money,goods_value,game.selected_tool,game.tool_levels[game.selected_tool]
    ]
    market_buttons.sell.disabled = goods_value <= 0
    market_buttons.seeds.disabled = game.money < 6
    market_buttons.upgrade.disabled = game.money < 30 or int(game.tool_levels[game.selected_tool]) >= 5
    market_buttons.expand.disabled = game.land_expanded or game.money < 100
    market_buttons.greenhouse.disabled = not game.land_expanded or game.greenhouse_unlocked or game.money < 180

func show_market(value: bool) -> void:
    if market_panel:
        market_panel.visible = value
    if value:
        if inventory_panel:
            inventory_panel.visible = false
        Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
        refresh_market()
    elif game and not game.is_paused:
        Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func is_market_open() -> bool:
    return market_panel != null and market_panel.visible

func _market_sell() -> void:
    if game:
        game.sell_all_products()
    refresh_market()

func _market_seeds() -> void:
    if game:
        game.buy_seed_pack()
    refresh_market()

func _market_upgrade() -> void:
    if game:
        game.upgrade_selected_tool()
    refresh_market()

func _market_expand() -> void:
    if game:
        game.unlock_expansion()
    refresh_market()

func _market_greenhouse() -> void:
    if game:
        game.unlock_greenhouse()
    refresh_market()

func _close_market() -> void:
    show_market(false)

func toggle_inventory() -> void:
    if inventory_panel:
        inventory_panel.visible = not inventory_panel.visible

func show_pause(value: bool) -> void:
    if pause_overlay:
        pause_overlay.visible = value
    if value:
        if inventory_panel:
            inventory_panel.visible = false
        show_market(false)

func _resume_game() -> void:
    if game:
        game.set_paused(false)

func _save_game() -> void:
    if game:
        game.save_game()
        toast("Сохранение записано")

func _exit_game() -> void:
    if game:
        game.exit_game()

func set_tutorial(message: String) -> void:
    if tutorial_info:
        tutorial_info.text = message

func _on_quality_selected(index: int) -> void:
    if game:
        game.set_quality(index)

func toast(message: String) -> void:
    if toast_label:
        toast_label.text = message
        toast_time = 2.4
        toast_label.modulate.a = 0.0
        var tween := create_tween()
        tween.tween_property(toast_label,"modulate:a",1.0,0.16)
        tween.tween_interval(2.0)
        tween.tween_property(toast_label,"modulate:a",0.0,0.24)


func _build_main_menu() -> void:
    main_menu = ColorRect.new()
    main_menu.name = "MainMenu"
    main_menu.color = Color(0.035,0.055,0.04,0.94)
    main_menu.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    main_menu.mouse_filter = Control.MOUSE_FILTER_STOP
    add_child(main_menu)
    var backdrop := ColorRect.new()
    backdrop.color = Color(0.20,0.29,0.19,0.22)
    backdrop.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    backdrop.mouse_filter = Control.MOUSE_FILTER_IGNORE
    main_menu.add_child(backdrop)
    var panel := PanelContainer.new()
    panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
    panel.position = Vector2(-230,-280)
    panel.custom_minimum_size = Vector2(460,560)
    panel.add_theme_stylebox_override("panel",_panel_style(Color(0.10,0.15,0.11,0.98),Color(0.82,0.72,0.49,0.95),22))
    main_menu.add_child(panel)
    var column := VBoxContainer.new()
    column.add_theme_constant_override("separation",13)
    panel.add_child(column)
    var eyebrow := Label.new()
    eyebrow.text = "YOUR LITTLE PLACE IN THE WORLD"
    eyebrow.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    eyebrow.add_theme_font_size_override("font_size",11)
    eyebrow.add_theme_color_override("font_color",Color(0.72,0.79,0.64))
    column.add_child(eyebrow)
    var title := Label.new()
    title.text = "LITTLE FARM"
    title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    title.add_theme_font_size_override("font_size",42)
    title.add_theme_color_override("font_color",Color(0.97,0.87,0.64))
    column.add_child(title)
    var subtitle := Label.new()
    subtitle.text = "Маленькая ферма. Большая история."
    subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    subtitle.add_theme_font_size_override("font_size",15)
    subtitle.add_theme_color_override("font_color",Color(0.84,0.87,0.77))
    column.add_child(subtitle)
    var spacer := Control.new()
    spacer.custom_minimum_size.y = 22
    column.add_child(spacer)
    var continue_button := _add_market_button(column,"Продолжить ферму",Callable(self,"_start_game"))
    continue_button.custom_minimum_size = Vector2(390,52)
    continue_button.add_theme_font_size_override("font_size",18)
    var guide_button := _add_market_button(column,"Начать с обучением",Callable(self,"_start_tutorial"))
    guide_button.custom_minimum_size = Vector2(390,46)
    var settings_label := Label.new()
    settings_label.text = "НАСТРОЙКИ ГРАФИКИ"
    settings_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    settings_label.add_theme_font_size_override("font_size",11)
    settings_label.add_theme_color_override("font_color",Color(0.72,0.79,0.64))
    column.add_child(settings_label)
    var menu_quality := OptionButton.new()
    menu_quality.add_item("Низкое · слабые ноутбуки",0)
    menu_quality.add_item("Среднее",1)
    menu_quality.add_item("Высокое",2)
    menu_quality.select(game.quality_level if game else 1)
    menu_quality.item_selected.connect(_on_quality_selected)
    column.add_child(menu_quality)
    var controls := Label.new()
    controls.text = "WASD движение  ·  мышь осмотр  ·  Shift бег\nЛКМ инструмент  ·  E действие  ·  Tab инвентарь"
    controls.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    controls.add_theme_font_size_override("font_size",12)
    controls.add_theme_color_override("font_color",Color(0.76,0.8,0.72))
    column.add_child(controls)
    var quit := _add_market_button(column,"Выйти",Callable(self,"_exit_game"))
    quit.custom_minimum_size = Vector2(390,38)
    main_menu.modulate.a = 0.0
    var tween := create_tween()
    tween.tween_property(main_menu,"modulate:a",1.0,0.45)

func show_main_menu() -> void:
    if main_menu:
        main_menu.visible = true
    if info:
        info.visible = false
    if tutorial_panel:
        tutorial_panel.visible = false
    Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func _start_game() -> void:
    if game:
        game.begin_play(false)

func _start_tutorial() -> void:
    if game:
        game.begin_play(true)

func hide_main_menu() -> void:
    if main_menu:
        var tween := create_tween()
        tween.tween_property(main_menu,"modulate:a",0.0,0.22)
        tween.tween_callback(func(): main_menu.visible = false)
    if info:
        info.visible = true
    if tutorial_panel:
        tutorial_panel.visible = true


func _style_button(button: Button) -> void:
    var normal := StyleBoxFlat.new()
    normal.bg_color = Color(0.22,0.31,0.22,0.96)
    normal.border_color = Color(0.62,0.68,0.48,0.72)
    normal.set_border_width_all(1)
    normal.set_corner_radius_all(9)
    normal.content_margin_left = 12
    normal.content_margin_right = 12
    normal.content_margin_top = 8
    normal.content_margin_bottom = 8
    var hover := normal.duplicate() as StyleBoxFlat
    hover.bg_color = Color(0.31,0.43,0.28,1.0)
    hover.border_color = Color(0.91,0.81,0.57,0.95)
    var pressed := normal.duplicate() as StyleBoxFlat
    pressed.bg_color = Color(0.15,0.22,0.16,1.0)
    button.add_theme_stylebox_override("normal",normal)
    button.add_theme_stylebox_override("hover",hover)
    button.add_theme_stylebox_override("pressed",pressed)
    button.add_theme_stylebox_override("focus",hover)
    button.add_theme_color_override("font_color",Color(0.96,0.93,0.82))
    button.add_theme_color_override("font_hover_color",Color(1.0,0.96,0.8))
    button.add_theme_color_override("font_pressed_color",Color(0.88,0.9,0.78))
    button.add_theme_color_override("font_disabled_color",Color(0.55,0.59,0.52))

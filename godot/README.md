# THE MOTEL — 3D rebuild

Separate Godot 4 project for the downloadable Windows game. The existing React/Vite prototype remains untouched.

## Визуальный стиль

- Сохранён лёгкий Godot 4.3 Compatibility renderer; визуальный акцент сделан на свете, материале и композиции, а не на тяжёлых постэффектах.
- Основные стены, полы, гостевые комнаты, служебная зона и парковка используют процедурный weathering shader: мягкие пятна, неоднородность покрытия и разная шероховатость без внешних текстурных пакетов.
- В коридоре, номерах и холле добавлен оригинальный выцветший орнамент старых обоев, созданный в SVG и смешиваемый с базовым материалом через shader.
- В коридоре и холле медленно перемещаются небольшие пылинки; эффект лёгкий и рассчитан на совместимость с GL Compatibility.
- На парковке добавлены дождевые частицы, мокрые лужи с бликами от фонарей и отдельная мерцающая подсветка вывески MOTEL.
- Четыре припаркованные машины получили более читаемый силуэт: отдельные стёкла, стойки окон, боковые зеркала, дверные швы и ручки, решётки радиатора, номера и дополнительные световые элементы; всё собрано из лёгкой геометрии без внешних моделей.
- Фасад холла получил отдельные оконные переплёты, цокольный пояс, карниз, вертикальные архитектурные элементы и более проработанный козырёк входа со встроенным тёплым светом.
- Гостевые номера дополнены ножками кроватей, складками покрывал, нейтральными абстрактными картинами и деталями прикроватных ламп; эти элементы декоративные и не добавляют сюжетных подсказок.
- Добавлен процедурный звуковой фон без внешних аудиофайлов: тихий электрический гул внутри, дождевой шум и ветер с плавным переходом громкости между холлом и парковкой.
- В холле добавлено слабое бирюзовое свечение автоматов с напитками, чтобы интерьер читался в темноте несколькими разными цветовыми температурами.
- Ночная цветовая схема строится на холодном зелёно-бирюзовом ambient-свете и тёплых практических источниках света.
- Добавлены обычный depth fog, filmic tonemapping, сниженная насыщенность, контраст и сдержанное свечение ламп.
- Поверх изображения применяется ненавязчивый аналоговый слой: виньетка, мелкое зерно, очень слабые scanlines и лёгкая цветовая аберрация по краям. HUD рисуется поверх эффекта и остаётся читаемым.
- Тяжёлый volumetric fog и дорогостоящие сторонние текстурные ассеты пока намеренно не используются: сначала проверяется стабильная картинка и производительность на Windows.

## Current prototype

- First-person movement with WASD, mouse look and Shift sprint.
- Pause menu on Esc with resume, settings and save-and-exit actions; audio volume, mouse sensitivity and fullscreen preferences are saved locally.
- A toggleable flashlight on F, with charge and spare-battery management.
- Procedural ambience (interior electrical hum, exterior rain and wind) with smooth indoor/outdoor transitions, plus movement-paced footsteps.
- Interaction ray with contextual Russian prompts on E.
- Focused inspection of room doors, drawers and light switches on Q, with a contextual description panel.
- Room-by-room reports on R, available while standing inside a room.
- A motel inspection journal on J: inspected rooms show their current door, drawer and lighting states; changing a room resets its inspection status.
- Night patrol starts by taking the physical tablet from reception; its map tracks the route and checkpoints automatically.
- An interactive supply computer at reception opens the motel purchasing terminal. The motel has an in-game cash balance and an inventory of batteries, cleaning kits, light bulbs and first-aid kits.
- Flashlight charge drains while it is on. Spare batteries purchased through the terminal are consumed automatically when the current charge runs out.
- A motel corridor with five room entrances.
- Room interiors with basic furniture and warm practical lighting.
- Doors open and close on animated hinges; wall openings allow the player to enter rooms.
- Compatibility renderer, dynamic shadows from the player flashlight, and restrained ambient lighting.

## Controls

- WASD — движение
- Мышь — осмотр
- Shift — бег
- E — взаимодействие
- F — включить или выключить фонарик
- Q — осмотреть выбранный объект
- R — открыть отчёт текущего номера (только внутри комнаты)
- J — открыть общий журнал осмотра мотеля
- E на компьютере ресепшена — открыть магазин расходников
- M — открыть или закрыть карту планшета ночного обхода
- F — фонарик; заряд расходуется, запасные аккумуляторы автоматически устанавливаются из инвентаря
- Esc — пауза; в меню доступны настройки и выход

## Run locally

Install Godot 4.3 or newer, open `godot/project.godot`, and run the project. Export templates are required to create a Windows executable.

## Windows build

The repository includes a Windows x64 export preset. Each successful export validates the Godot project and smoke-tests the playable scene before packaging. The CI workflow installs the Linux Godot editor and official export templates, then cross-exports the Windows build. The output package contains `THE_MOTEL.exe`, `THE_MOTEL.pck`, and a Russian instruction file.

## Not implemented yet

- Final environment art, materials and detailed room props.
- Guest characters, dialogue, day/evening shift and motel economy.
- Monster models, animations, AI and encounter logic.
- Полноценный авторский саунд-дизайн, музыка и голоса; несколько слотов сохранения и расширенные настройки.
- Performance profiling on low-end laptops and real Windows playtesting.

Проект остаётся в активной разработке: базовые системы мотеля и ночного обхода уже работают, но финальное окружение, персонажи, встречи и сюжетная часть ещё не завершены.


### Supply computer and purchases
- Look at the computer monitor on the reception counter and press E.
- Purchases use the motel's in-game balance only; there are no real-money payments.
- Purchased items are added to the shared motel inventory and remain available to gameplay systems.
- Flashlight batteries are already connected to gameplay: charge drains while the flashlight is on, and one spare battery is consumed automatically at 0%.
- Cleaning kits, replacement bulbs and first-aid kits are tracked in inventory for the maintenance, room-cleaning and health systems as those gameplay loops are implemented.

### Обслуживание и расходники

В служебном помещении есть две задачи: убрать загрязнение набором уборки и восстановить потолочное освещение заменой лампы. Во всех пяти гостевых номерах также появились отдельные участки загрязнения, которые можно очистить тем же набором. На парковке добавлена отдельная уборка мусора и загрязнённого участка. Для каждой работы требуется соответствующий расходник со склада. Состояние уборки каждого номера и парковки отдельно отображается в списке заданий смены на компьютере ресепшена. Там же показан общий счётчик выполненных работ и статус ночного обхода. При выполнении предмет списывается, объект обслуживания меняет состояние, а результат сохраняется между запусками. Если запаса нет, задача остаётся доступной после покупки материалов на компьютере ресепшена. Исправленное освещение восстанавливается и после загрузки сохранения.

## Сохранение прогресса

Игра автоматически сохраняет состояние в локальный файл `user://motel_save.cfg`. Сохраняются баланс, склад расходников, состояние дверей/ящиков/освещения и отметки осмотра комнат, а также каждый завершённый этап ночного обхода. Покупки и расход аккумуляторов записываются сразу; прогресс обхода и изменения комнат — по мере выполнения. Сохранение хранится на устройстве игрока и не требует подключения к интернету. Громкость, чувствительность мыши и полноэкранный режим отдельно сохраняются в `user://motel_settings.cfg`.

## Night patrol tablet
- The player takes a physical tablet from the reception counter with E.
- Taking it starts the patrol and opens the motel floor plan.
- Press M to open or close the map while carrying the tablet.
- Patrol checkpoints are registered automatically when the player enters the required area in route order.
- Return to reception to finish the route. The tablet remains visible in the player's hands.

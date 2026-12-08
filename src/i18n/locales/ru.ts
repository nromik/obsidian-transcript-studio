import type { Locale } from '../types';

export const ru = {
  'media.youtube.openInYouTube': 'Открыть в YouTube',
  'media.youtube.invalidHostedAddress':
    'Для плеера нужен HTTPS-адрес без учётных данных, параметров запроса и фрагмента.',
  'media.youtube.loadingHostedYouTube':
    'Загрузка YouTube через плеер Transcript Studio на GitHub Pages…',
  'media.youtube.hostedPlayerUnavailable':
    'Не удалось загрузить YouTube-плеер. Проверьте подключение и размещение страницы плеера.',
  'support.systemCopied': 'Сведения о системе скопированы.',
  'support.destination': 'Репозиторий GitHub: {repository}',
  'support.heading': 'Поддержка и диагностика',
  'support.report': 'Сообщить об ошибке',
  'support.feature': 'Предложить функцию',
  'support.description': 'Описание проблемы',
  'support.steps': 'Шаги воспроизведения',
  'support.expected': 'Ожидаемое поведение',
  'support.actual': 'Фактическое поведение',
  'support.diagnostics': 'Диагностика',
  'support.includeEvents': 'Включить последние события диагностики',
  'support.includeStack': 'Включить очищенные позиции стека',
  'support.preview': 'Предпросмотр полного отчёта',
  'support.privacy':
    'Заметки и транскрипции автоматически не включаются. Проверьте отчёт ниже и удалите личные данные из своего описания. GitHub Issues могут быть публичными. Копирование и экспорт работают без интернета; экспорт создаёт новый Markdown-файл в хранилище.',
  'support.stackPrivacy':
    'Сохраняются только числовые позиции в сборке Transcript Studio. Сообщения исключений, имена функций и пути удаляются. Позиции стека могут быть недоступны.',
  'support.consent':
    'Я проверил отчёт и согласен открыть его на GitHub, где он может быть публичным.',
  'support.copy': 'Копировать отчёт',
  'support.export': 'Экспортировать отчёт',
  'support.github': 'Перейти на GitHub',
  'support.copied': 'Отчёт скопирован.',
  'support.exported': 'Отчёт экспортирован в новый Markdown-файл в хранилище.',
  'support.opened':
    'Запрошено открытие GitHub. Проверьте и отправьте issue там; плагин его не отправлял.',
  'support.copiedAndOpened':
    'Полный отчёт скопирован: URL слишком длинный. Вставьте его в GitHub issue и отправьте самостоятельно.',
  'support.deliveryFailed':
    'Не удалось выполнить действие. Отчёт остался в окне; попробуйте скопировать или экспортировать его.',
  'support.invalidRepository':
    'В этой сборке не указан корректный feedback-репозиторий GitHub. Отчёт можно скопировать или экспортировать.',
  'support.logs': 'Просмотреть журнал диагностики',
  'support.system': 'Копировать сведения о системе',
  'support.clear': 'Очистить журнал диагностики',
  'support.close': 'Закрыть',

  'diagnostics.draftRetained':
    'Не удалось сохранить. Черновик сохранён в редакторе; скопируйте его перед закрытием или повторите сохранение.',
  'diagnostics.settingsUnavailable':
    'Не удалось прочитать настройки. Перезагрузите плагин перед сохранением настроек.',
  'diagnostics.retry': 'Повторить',
  'diagnostics.invalidMarkdown': 'Не удалось обработать часть Markdown. Проверьте исходный файл.',
  'diagnostics.operationFailed':
    'Не удалось выполнить операцию Transcript Studio. Повторите действие.',
  'ui.interfaceLanguage': 'Язык интерфейса',
  'ui.languageAuto': 'Авто (язык Obsidian)',
  'ui.languageReload':
    'Новые меню и уведомления используют выбранный язык. Для обновления уже открытых видов, подсказок и диалогов откройте их заново. Названия команд обновятся после перезагрузки плагина. Сначала сохраните правки.',
  'edit.finishBeforeSwitchingViews':
    'Сохраните или отмените редактирование текста перед переключением вида.',
  'edit.finishBeforeSwitchingNotes':
    'Сохраните или отмените редактирование текста перед переключением заметки.',
  'chapters.undone': 'Импорт глав отменён.',
  'command.export': 'Экспорт транскрипции',
  'command.open': 'Открыть транскрипцию',
  'command.undoText': 'Отменить последнее изменение текста транскрипции',
  'command.undoChapters': 'Отменить импорт глав',
  'chapters.transcript': 'Транскрипция: {code}',
  'chapters.nearestToleranceMustBeANonnegativeSafe':
    'Допуск должен быть неотрицательным безопасным целым числом миллисекунд.',
  'chapters.lineNoValidTimeOrTitleFound': 'Строка {line}: не найдены корректное время или название',
  'chapters.rangeEndIgnored': '; конец диапазона проигнорирован',
  'chapters.lineFirstTimeUsedFormattingNormalized':
    'Строка {line}: использована первая отметка времени; формат нормализован{rangeNote}.',
  'chapters.lineMatchedTo': 'Строка {line}: {requested} сопоставлено с {matched}.',
  'chapters.lineNoUnambiguousMatchingSegment':
    'Строка {line}: не найден однозначно соответствующий сегмент',
  'chapters.lineDuplicateSegmentStart': 'Строка {line}: повторяющееся начало сегмента',
  'chapters.lineDuplicateChapterBoundary': 'Строка {line}: повторяющаяся граница главы',
  'chapters.noChaptersSupplied': 'Главы не указаны',
  'chapters.chapterOrderChangedExplicitlyAllowSorting':
    'Порядок глав изменён: разрешите сортировку',
  'chapters.sourceChangedPreviewAgain': 'Исходный текст изменён. Повторите предпросмотр.',
  'chapters.resolveGitConflictsFirst': 'Сначала разрешите конфликты Git.',
  'chapters.unclosedFrontmatter': 'Незакрытый блок свойств YAML',
  'chapters.sourceChangedSinceImportUndoRefusedTo':
    'После импорта исходный текст изменился. Отмена заблокирована для сохранения новых правок.',
  'chapters.orphanLegacyChapterLabelsRequireManualReview':
    'Устаревшие названия без соответствующих глав требуют ручной проверки.',
  'chapters.legacyChaptersMustBeAListOf': 'Устаревшие главы должны быть списком строк.',
  'chapters.invalidLegacyChapterLabels': 'Некорректные устаревшие названия глав.',
  'chapters.invalidLegacyChapterLabel': 'Некорректное устаревшее название главы.',
  'chapters.legacyChapterLabelMustBeANonempty':
    'Устаревшее название главы должно быть непустой строкой без переносов.',
  'chapters.transcriptDiagnosticsBlockChapterChanges':
    'Ошибки транскрипции блокируют изменение глав.',
  'chapters.duplicateChapterBoundary': 'Повторяющаяся граница главы.',
  'chapters.invalidChapterTitle': 'Некорректное название главы.',
  'chapters.chapterRequiresAUniqueExactSegmentStart':
    'Начало главы должно точно совпадать с единственным началом сегмента.',
  'chapters.markdownAndImportedChaptersConflictResolveManually':
    'Главы Markdown конфликтуют с импортируемыми. Разрешите конфликт вручную перед объединением.',
  'chapters.importModal.transcriptChapters': 'Главы транскрипции',
  'chapters.importModal.oneChapterPerLineFirstTimeIs':
    'Одна глава на строку; первая отметка времени задаёт начало',
  'chapters.importModal.allowNearestMatch': 'Разрешить ближайшее совпадение',
  'chapters.importModal.nearestToleranceSeconds': 'Допуск совпадения (секунды)',
  'chapters.importModal.confirmSortingChaptersByTimestamp':
    'Подтвердить сортировку глав по времени',
  'chapters.importModal.existingChapters': 'Существующие главы',
  'chapters.importModal.replace': 'Заменить',
  'chapters.importModal.mergeRejectDuplicateBoundaries': 'Объединить (без повторяющихся границ)',
  'chapters.importModal.reviewChangesBeforeApplyingOnlyChapterHeadings':
    'Проверьте изменения перед применением. Изменятся только заголовки глав и устаревшие метаданные глав. Импорт можно отменить до следующего изменения заметки.',
  'chapters.importModal.settingsCouldNotBeSaved': 'Не удалось сохранить настройки: {error}',
  'chapters.importModal.reviewChapterChanges': 'Проверка изменений глав',
  'chapters.importModal.chapterPreview': 'Предпросмотр глав',
  'chapters.importModal.detailedReport': 'Подробный отчёт',
  'chapters.importModal.preview': 'Предпросмотр',
  'chapters.importModal.removeAllChapters': 'Удалить все главы…',
  'chapters.importModal.cancel': 'Отмена',
  'chapters.importModal.back': 'Назад',
  'chapters.importModal.copyReport': 'Копировать отчёт',
  'chapters.importModal.showInformationDebug': 'Показать сведения для отладки',
  'chapters.importModal.clipboardUnavailable': 'Буфер обмена недоступен',
  'chapters.importModal.reportCopied': 'Отчёт скопирован.',
  'chapters.importModal.reportSelectedPressCtrlCmdCTo':
    'Отчёт выделен. Нажмите Ctrl/Cmd+C для копирования.',
  'chapters.importModal.contextChangedPreviewAgain': 'Контекст изменён. Повторите предпросмотр.',
  'chapters.importModal.chapterChangesAppliedUseTranscriptStudioUndo':
    'Изменения глав применены. Для отмены используйте Transcript Studio: Отменить импорт глав.',
  'chapters.importModal.changesWereNotApplied': 'Изменения не применены: {error}',
  'chapters.importModal.checkingChapterChanges': 'Проверка изменений глав…',
  'chapters.importModal.editorHasUnsavedChangesSaveBeforePreview':
    'В редакторе есть несохранённые изменения. Сохраните их перед предпросмотром.',
  'chapters.importModal.frontmatterMustBeAMapping':
    'Свойства YAML должны быть отображением ключей и значений',
  'chapters.importModal.unsupportedTranscriptFormatVersion':
    'Неподдерживаемая версия формата транскрипции.',
  'chapters.importModal.thisNoteHasNoChaptersToRemove': 'В этой заметке нет глав для удаления.',
  'chapters.importModal.confirmSortingChaptersByTimestamp2':
    'Подтвердите сортировку глав по времени.',
  'chapters.importModal.warning': 'Предупреждение: {warning}',
  'chapters.importModal.error': 'Ошибка: {error}',
  'chapters.importModal.changesBlocked': 'Изменения заблокированы: {error}{errorCount}',
  'chapters.importModal.remove': {
    one: 'Удалить {count} главу',
    few: 'Удалить {count} главы',
    many: 'Удалить {count} глав',
    other: 'Удалить {count} главы',
  },
  'chapters.importModal.removeChapterDefinitions': 'Удалить определения глав',
  'chapters.importModal.applyChapters': 'Применить главы',
  'chapters.importModal.transcriptTextAndOrdinaryHeadingsWillBe':
    '{label}. Текст транскрипции и обычные заголовки будут сохранены.',
  'chapters.importModal.readyChaptersWarningsReviewBeforeApplying':
    'Готово: глав — {chapters}, предупреждений — {warnings}. Проверьте перед применением.',
  'chapters.importModal.s': '{seconds} с',
  'chapters.importModal.sourceSegmentsNearestTolerance':
    '{reportDetails}\nСегментов в источнике: {segments}. Допуск: {tolerance}.',
  'chapters.importModal.changesBlocked2': 'Изменения заблокированы: {error}',
  'chapters.rename.resolveSourceConflictMarkersBeforeEditing':
    'Перед редактированием разрешите конфликты в исходном тексте.',
  'chapters.rename.enterASingleLineChapterTitle': 'Введите название главы без переносов строк.',
  'chapters.rename.chapterIsMissingOrAmbiguousReopenChapters':
    'Глава отсутствует или неоднозначна. Откройте главы заново.',
  'chapters.rename.chapterHeadingChanged': 'Заголовок главы изменён.',
  'chapters.rename.enterAValidChapterTitleWithoutClosing':
    'Введите корректное название главы без закрывающих маркеров заголовка.',
  'export.engine.selectExistingChapterStartTimes': 'Выберите существующие отметки начала глав.',
  'export.engine.youTubeRequiresAtLeastThreeChaptersStarting':
    'YouTube требует не менее трёх глав, начиная с 00:00, длительностью не менее 10 секунд каждая.',
  'export.engine.unsupportedMediaURL': 'Неподдерживаемая ссылка на медиа.',
  'export.engine.controlCharactersAreNotAllowedInPaths': 'Управляющие символы в путях запрещены.',
  'export.engine.useARelativeVaultDirectoryAndA':
    'Используйте относительный путь в хранилище и простое имя файла.',
  'export.exportModal.exportSettings': 'Настройки экспорта',
  'export.exportModal.livePreview': 'Предпросмотр',
  'export.exportModal.format': 'Формат',
  'export.exportModal.markdown': 'Markdown',
  'export.exportModal.text': 'Текст',
  'export.exportModal.youTubeChapters': 'Главы YouTube',
  'export.exportModal.mediaExtendedLinks': 'Ссылки Media Extended',
  'export.exportModal.chapters': 'Главы',
  'export.exportModal.speakers': 'Говорящие',
  'export.exportModal.startTime': 'Время начала',
  'export.exportModal.endTime': 'Время окончания',
  'export.exportModal.milliseconds': 'Миллисекунды',
  'export.exportModal.metadata': 'Метаданные',
  'export.exportModal.originalMarkdownContent': 'Исходное содержимое Markdown',
  'export.exportModal.boundedMediaClip': 'Ограниченный фрагмент медиа',
  'export.exportModal.mediaURL': 'Ссылка на медиа',
  'export.exportModal.selectedChapterStartsMillisecondsBlankAll':
    'Начало выбранных глав (миллисекунды; пусто — все)',
  'export.exportModal.exportDirectory': 'Папка экспорта',
  'export.exportModal.filenameWithoutExtension': 'Имя файла без расширения',
  'export.exportModal.exportsUseTheSavedSnapshotLoadedWhen':
    'Экспорт использует сохранённый снимок на момент открытия диалога. Источник не изменяется. TXT сохраняет синтаксис Markdown в тексте.',
  'export.exportModal.exportPreview': 'Предпросмотр экспорта',
  'export.exportModal.copy': 'Копировать',
  'export.exportModal.copied': 'Скопировано.',
  'export.exportModal.copyFailed':
    'Не удалось скопировать. Повторите попытку или создайте файл экспорта.',
  'export.exportModal.creating': 'Создание…',
  'export.exportModal.createFailed':
    'Не удалось создать экспорт. Проверьте папку, имя файла и права записи, затем повторите попытку.',
  'export.exportModal.createExportFile': 'Создать файл экспорта',
  'export.exportModal.destinationAlreadyExistsChooseAnotherFilename':
    'Файл уже существует. Выберите другое имя.',
  'export.exportModal.exportCreated': 'Экспорт создан: {path}',
  'ui.displaySettings': 'Настройки отображения',
  'ui.openMarkdownAndTranscriptStudio': 'Открыть Markdown и Transcript Studio',
  'ui.openInMarkdown': 'Открыть в Markdown',
  'ui.transcriptPlayback': 'Воспроизведение транскрипции',
  'ui.transcriptStudio': 'Transcript Studio',
  'ui.displaySettingsLocalOverrideActive': 'Настройки отображения — действуют локальные настройки',
  'ui.confirm': 'Подтвердить',
  'ui.scopeThisTab': 'Только для этой вкладки',
  'ui.scopeThisTabDescription': 'Изменения сразу применяются только к этой вкладке.',
  'ui.scopeGlobalDescription':
    'Изменения общих настроек сразу влияют на использующие их вкладки. Локальные переопределения сохраняются.',
  'ui.overrideForThisView': 'Переопределить для этого вида',
  'ui.settingsApplyToThisViewOnly': 'Настройки применяются только к этому виду.',
  'ui.usingGlobalSettings': 'Используются глобальные настройки.',
  'ui.overriddenForThisView': 'Переопределено для этого вида',
  'ui.resetToGlobal': 'Сбросить к глобальным',
  'ui.videoPlayer': 'Видеоплеер',
  'ui.showVideo': 'Показать видео',
  'ui.thisViewOnlyHideToPausePlay':
    'Только для этого вида. Скрытие приостанавливает видео; воспроизведение возвращает его.',
  'ui.videoHeight': 'Высота видео',
  'ui.thisViewOnlyPx': 'Только для этого вида · 200–900 px.',
  'ui.layout': 'Компоновка',
  'ui.grouping': 'Группировка',
  'ui.paragraph': 'Абзац',
  'ui.segment': 'Сегмент',
  'ui.joinSentences': 'Объединять предложения',
  'ui.collapseAllSections': 'Свернуть все разделы',
  'ui.timestamps': 'Таймкоды',
  'ui.visibility': 'Видимость',
  'ui.atChapterHeadings': 'В заголовках глав',
  'ui.atParagraphBeginnings': 'В начале абзацев',
  'ui.atEachSegment': 'У каждого сегмента',
  'ui.appearance': 'Оформление',
  'ui.timestampDisplay': 'Отображение таймкодов',
  'ui.start': 'Начало',
  'ui.range': 'Диапазон',
  'ui.duration': 'Длительность',
  'ui.timeFormat': 'Формат времени',
  'ui.useMSsMmSsHhMm': 'Используйте m:ss, mm:ss, hh:mm:ss или добавьте .SSS для миллисекунд.',
  'ui.timeFormatPresets': 'Готовые форматы времени',
  'ui.timestampFormatHelpTokensExamplesAndFractional':
    'Справка по формату таймкодов: обозначения, примеры и доли секунды',
  'ui.timestampFormat': 'Формат таймкодов',
  'ui.examplesBelowUseMinuteSecondsOnlyH':
    'В примерах: 1 минута 30,123 секунды. Часы включаются только через h или hh; m:ss скрывает часы даже в длинных записях. Без часов минуты показывают общее число минут.',
  'ui.formatYouEnter': 'Вводимый формат',
  'ui.whatYouSee': 'Результат',
  'ui.hHhHoursMMmMinutesS':
    'h / hh — часы; m / mm — минуты; s / ss — секунды. Две буквы добавляют ведущий ноль. Текст заключайте в скобки, например m [минут] s [секунд], или экранируйте символ обратной косой чертой: \\m.',
  'ui.fractionalSecondsAreControlledByTheFormat':
    'Доли секунды задаются форматом: .f — десятые, .ff — сотые, .fff — миллисекунды. Цифры отсекаются без округления. Поддерживается запятая: ss,ff. Дополнительные f (до семи) добавляют нули, так как точность источника — миллисекунды. Уберите f, чтобы скрыть доли секунды.',
  'ui.timestampColor': 'Цвет таймкодов',
  'ui.customColor': 'Свой цвет',
  'ui.usingThemeColor': 'Используется цвет темы',
  'ui.useThemeColor': 'Использовать цвет темы',
  'ui.boldTimestamps': 'Жирные таймкоды',
  'ui.italicTimestamps': 'Курсивные таймкоды',
  'ui.underlineTimestamps': 'Подчёркнутые таймкоды',
  'ui.timestampEnclosure': 'Обрамление таймкодов',
  'ui.openingSymbol': 'Открывающий символ',
  'ui.closingSymbol': 'Закрывающий символ',
  'ui.durationMarker': 'Маркер длительности',
  'ui.customMarker': 'Свой маркер',
  'ui.markerPosition': 'Положение маркера',
  'ui.before': 'До',
  'ui.after': 'После',
  'ui.livePreview': ' Предпросмотр',
  'ui.enterValidStartAndEndTimesEnd':
    'Введите корректное время начала и окончания; окончание не может быть раньше начала.',
  'ui.timestampsAreHidden': 'Таймкоды скрыты.',
  'ui.reset': 'Сбросить',
  'ui.showSpeakerName': 'Показывать имя говорящего',
  'ui.stickySpeakerHeader': 'Закреплять заголовок говорящего',
  'ui.speakerDisplayMode': 'Отображение говорящих',
  'ui.asInMarkdown': 'Как в Markdown',
  'ui.grouped': 'С группировкой',
  'ui.everyParagraph': 'В каждом абзаце',
  'ui.repeatSpeakerAtChapterStart': 'Повторять имя говорящего в начале главы',
  'ui.displayStyle': 'Стиль отображения',
  'ui.boldSpeakerName': 'Жирное имя говорящего',
  'ui.speakerColorMode': 'Цвета говорящих',
  'ui.automatic': 'Автоматически',
  'ui.singleColor': 'Один цвет',
  'ui.speakerColor': 'Цвет говорящего',
  'ui.resetSpeakerAppearance': 'Сбросить оформление говорящих',
  'ui.livePreview2': 'Предпросмотр',
  'ui.speaker': 'Говорящий 1',
  'ui.whatIsConsciousness': 'Что такое сознание?',
  'ui.speaker2': 'Говорящий 2',
  'ui.letUsExploreTheQuestion': 'Давайте исследуем этот вопрос.',
  'ui.playback': 'Воспроизведение',
  'ui.followPlaybackByDefault': 'Следовать за воспроизведением по умолчанию',
  'ui.makeGlobal': 'Применить глобально',
  'ui.applyLocalOverridesToGlobalSettingsThis':
    'Применить локальные настройки глобально? Это затронет другие виды.',
  'ui.restoreDefaults': 'Восстановить по умолчанию',
  'ui.restoreFactoryGlobalSettingsThisAffectsOther':
    'Восстановить исходные глобальные настройки? Это затронет другие виды.',
  'ui.doubleClickOrF': '{label} (двойной щелчок или F2)',
  'ui.speakerName': 'Имя говорящего',
  'ui.saveChangesThisSpeakerMarkerAndIts':
    'Сохранение изменит этот маркер говорящего и следующие за ним сегменты. «Сохранить для всех» изменит все маркеры с этим именем в документе.',
  'ui.speakerColor2': 'Цвет говорящего: {name}',
  'ui.appliesToThisSpeakerNameInAll':
    'Применяется к этому имени во всех документах. Markdown не изменяется.',
  'ui.color': 'Цвет',
  'ui.notSaved': 'Не сохранено: {error}',
  'ui.resetColor': 'Сбросить цвет',
  'ui.save': 'Сохранить',
  'ui.sourceChangedReopenTheChapterEditor':
    'Исходный текст изменился. Откройте редактор главы заново.',
  'ui.chapterTitle': 'Название главы',
  'ui.yAMLFrontmatterStartsAtLineShowingSaved':
    'Свойства YAML (начиная со строки 2): {error}. Показан сохранённый Markdown без преобразований.',
  'ui.diagnostics': 'Диагностика ({count}) — {path}',
  'ui.savedSourceWasNotChangedOpenMarkdown':
    'Сохранённый источник не изменён. Откройте Markdown, чтобы исправить указанные строки.',
  'ui.transcriptDiagnosticReport': 'Отчёт диагностики транскрипции',
  'ui.playbackRequiresAValidHTTPSYouTubeURL':
    'Для воспроизведения укажите корректную HTTPS-ссылку YouTube в свойстве video.',
  'ui.readOnlyMarkdownFallbackTranscriptControlsAnd':
    'Markdown только для чтения. Управление транскрипцией и изменение глав требуют поддерживаемого формата.',
  'ui.contents': 'Содержание',
  'ui.clickToCollapseOrExpandDoubleClick':
    'Щелчок — свернуть или развернуть; двойной щелчок — переименовать (F2)',
  'ui.playChapter': 'Воспроизвести главу «{title}» с {time}',
  'ui.renameSpeaker': 'Переименовать говорящего',
  'ui.changeSpeakerColor': 'Изменить цвет говорящего',
  'ui.clickToPlayDoubleClickToEdit': 'Щелчок — воспроизвести; двойной щелчок — редактировать (F2)',
  'ui.doubleClickToEditF': 'Двойной щелчок — редактировать (F2)',
  'ui.pauseVideo': 'Приостановить видео',
  'ui.showAndPlayVideo': 'Показать и воспроизвести видео',
  'ui.playVideo': 'Воспроизвести видео',
  'ui.stopFollowingVideo': 'Отключить следование за видео',
  'ui.resumeFollowing': 'Продолжить следование',
  'ui.followPausedByScrolling':
    'Следование приостановлено после ручной прокрутки. Вернуться к текущему месту видео.',
  'ui.followVideo': 'Следовать за видео',
  'ui.stopHighlightingActiveBlock': 'Отключить подсветку активного блока',
  'ui.highlightActiveBlock': 'Подсвечивать активный блок',
  'ui.hideSpeakers': 'Скрыть говорящих',
  'ui.showSpeakers': 'Показать говорящих',
  'ui.editCurrentBlock': 'Редактировать текущий блок',
  'ui.fOnAFocusedBlock': 'F2 на выделенном блоке',
  'ui.unpinVideo': 'Открепить видео',
  'ui.pinVideo': 'Закрепить видео',
  'ui.restoreEmbeddedVideo': 'Вернуть встроенное видео',
  'ui.openVideoInSeparateWindow': 'Открыть видео в отдельном окне',
  'ui.hideTimestamps': 'Скрыть таймкоды',
  'ui.showTimestamps': 'Показать таймкоды',
  'ui.expandAllSections': 'Развернуть все разделы',
  'ui.invalidSpeakerColor': 'Некорректный цвет говорящего.',
  'ui.editingContextChangedReopenTheEditor':
    'Контекст редактирования изменился. Откройте редактор заново.',
  'ui.sourceChangedYourDraftIsKeptCopy':
    'Исходный текст изменился. Черновик сохранён в редакторе; скопируйте его перед отменой и повторным открытием.',
  'ui.exportRequiresASupportedTranscriptFormatSee':
    'Экспорт требует поддерживаемого формата. См. диагностику в виде транскрипции.',
  'ui.chapterEditsBlockedUnsupportedFormatSeeDiagnostics':
    'Изменение глав заблокировано: неподдерживаемый формат. См. диагностику транскрипции.',
  'ui.openInTranscriptStudio': 'Открыть в Transcript Studio',
  'ui.importChapters': 'Импорт глав',
  'ui.contextChangedOrEditorHasUnsavedChanges':
    'Контекст изменился или в редакторе есть несохранённые изменения. Отмена заблокирована.',
  'ui.openTranscriptStudioToTheSide': 'Открыть Transcript Studio сбоку',
  'ui.openMarkdownToTheSide': 'Открыть Markdown сбоку',
  'ui.openMarkdownSource': 'Открыть исходный Markdown',
  'ui.checkInstallation': 'Проверить установку',
  'ui.transcriptStudioLoaded': 'Transcript Studio загружен.',
  'ui.automaticallyOpenTranscriptView': 'Автоматически открывать транскрипцию',
  'ui.defaultViewWhenOpeningANote': 'Вид при открытии заметки',
  'ui.transcript': 'Транскрипция',
  'ui.warnAboutUnsupportedFormat': 'Предупреждать о неподдерживаемом формате',
  'media.videoSession.couldNotOpenTheVideoWindow': 'Не удалось открыть окно видео.',
  'media.videoView.transcriptVideo': 'Видео транскрипции',
  'media.videoView.clickTranscriptTextToPlayItsVideo':
    'Щёлкните по тексту транскрипции для воспроизведения видео.',
  'media.youtube.playerWindowIsUnavailable': 'Окно плеера недоступно.',
  'media.youtube.playerClosed': 'Плеер закрыт.',
  'media.youtube.youTubeAPIDidNotLoadCheckYour':
    'Не удалось загрузить API YouTube. Проверьте подключение.',
  'media.youtube.loadingYouTube': 'Загрузка YouTube…',
  'media.youtube.ifPlaybackDoesNotStartPressPlay':
    'Если воспроизведение не начинается, нажмите кнопку воспроизведения в видео.',
  'media.youtube.youTubePlaybackUnavailableError':
    'Воспроизведение YouTube недоступно (ошибка {data}).',
  'media.youtube.pressPlayInTheVideoToStart': 'Нажмите кнопку воспроизведения в видео.',
  'media.youtube.youTubeTranscriptPlayer': 'Плеер YouTube для транскрипции',
  'proofreading.inlineEditor.editSegmentText': 'Редактировать текст сегмента',
  'proofreading.inlineEditor.replayFragment': 'Повторить фрагмент',
  'proofreading.inlineEditor.playPauseFragment': 'Воспроизвести / приостановить фрагмент',
  'proofreading.inlineEditor.loopFragment': 'Зациклить фрагмент',
  'proofreading.inlineEditor.saveForAll': 'Сохранить для всех',
  'proofreading.inlineEditor.discardUnsavedChanges': 'Отменить несохранённые изменения?',
  'proofreading.inlineEditor.pauseFragment': 'Приостановить фрагмент',
  'proofreading.inlineEditor.playFragment': 'Воспроизвести фрагмент',
  'proofreading.inlineEditor.canceledTextAvailable': 'Есть отменённая правка.',
  'proofreading.inlineEditor.restoreCanceledText': 'Восстановить',
  'proofreading.inlineEditor.dismissRecovery': 'Скрыть подсказку о черновике',
  'proofreading.inlineEditor.cancelRecoveryHint':
    'Последнюю отменённую правку можно восстановить в этой вкладке, пока исходник не изменён. Закрытие вкладки или перезагрузка удаляет её.',
  'proofreading.inlineEditor.saving': 'Сохранение…',
  'proofreading.segmentEdit.segmentChangedReopenTheEditor':
    'Сегмент изменился. Откройте редактор заново.',
  'proofreading.segmentEdit.segmentTextCannotBeEmpty': 'Текст сегмента не может быть пустым.',
  'proofreading.segmentEdit.editTextOnlyKeepTimestampSpeakerChapter':
    'Редактируйте только текст. Сохраните таймкод, говорящего и границы глав и абзацев.',
  'sourceWrite.editorHasUnsavedChangesSaveItBefore':
    'В редакторе есть несохранённые изменения. Сохраните их перед применением этой правки.',
  'speakers.rename.enterANonemptySpeakerNameWithoutLine':
    'Введите непустое имя говорящего без переносов строк и символа ].',
  'speakers.rename.speakerChangedReopenTheEditor': 'Говорящий изменился. Откройте редактор заново.',
  'speakers.rename.speakerNameWouldChangeTranscriptStructureChoose':
    'Это имя изменит структуру транскрипции. Выберите другое имя.',
  'diagnostics.invalidTimestampOrIncompleteRangeDuration':
    'Некорректный таймкод или неполный диапазон/длительность.',
  'diagnostics.explicitIntervalHasZeroDuration': 'Указанный интервал имеет нулевую длительность.',
  'diagnostics.timestampIsBeyondTheKnownMediaDuration':
    'Таймкод выходит за известную длительность медиа.',
  'diagnostics.localTimePeakFollowedByAReturn':
    'После скачка времени следует возврат к предыдущей шкале; проверьте обе отметки.',
  'diagnostics.endTimePrecedesStartTime': 'Время окончания раньше времени начала.',
  'diagnostics.timestampRangeHasNoTranscriptText': 'У диапазона времени нет текста транскрипции.',
  'diagnostics.moreThanOneSegmentHasThisStart': 'Несколько сегментов начинаются в это время.',
  'diagnostics.segmentTimeRangesOverlapCheckWhetherThis':
    'Диапазоны сегментов пересекаются; проверьте, намеренно ли это.',
  'diagnostics.segmentStartsBeforeThePreviousSegment': 'Сегмент начинается раньше предыдущего.',
  'diagnostics.yAMLFrontmatterHasNoClosingDelimiter':
    'В блоке свойств YAML нет закрывающего разделителя ---.',
  'diagnostics.unresolvedGitConflictMarkerResolveConflictsBefore':
    'Неразрешённый конфликт Git; разрешите конфликты перед редактированием глав.',
  'diagnostics.moreThanOneChapterHasThisStart': 'Несколько глав начинаются в это время.',
  'diagnostics.chapterTimesAreNotInAscendingOrder':
    'Время начала глав не упорядочено по возрастанию.',
  'diagnostics.lineColumn': 'строка {line}, столбец {column}',
  'diagnostics.yAMLProperties': 'Свойства YAML',
  'diagnostics.unsupportedTranscriptFormatVersionSupportedNumberOr':
    '{location}: Неподдерживаемое значение transcript-format-version: {version} ({type}). Поддерживается число 1 или отсутствие свойства. Markdown только для чтения; автоматического преобразования нет.',
  'commandTooltip.ctrl': 'Ctrl',
  'commandTooltip.meta': 'Meta',
  'commandTooltip.alt': 'Alt',
  'commandTooltip.shift': 'Shift',
  'headerActions.moreTranscriptActions': 'Другие действия с транскрипцией',
  'modalLayout.dialog': 'Диалог',
  'modalLayout.dragToMoveOrUseArrowKeys':
    '{title}. Перетащите для перемещения или используйте клавиши со стрелками.',
  'modalLayout.resizeExportSettingsAndPreview':
    'Изменить размеры настроек экспорта и предпросмотра',
  'projection.markdownChaptersTakePrecedenceOverYAMLChapter':
    'Главы Markdown имеют приоритет над главами в свойствах YAML.',
  'projection.unassigned': 'Без главы',
  'speakerAppearance.minimal': 'Минимальный',
  'speakerAppearance.icon': 'Значок',
  'speakerAppearance.label': 'Подпись',
  'speakerAppearance.avatar': 'Аватар',
  'speakerAppearance.divider': 'Разделитель',
  'timestampAppearance.none': 'Нет',
  'timestampAppearance.custom': 'Свой вариант',
  'timestampAppearance.timer': 'Таймер',
  'timestampAppearance.timerReset': 'Сброс таймера',
  'timestampAppearance.clock': 'Часы',
  'timestampAppearance.hourglass': 'Песочные часы',
  'timestampAppearance.watch': 'Наручные часы',
  'chapters.importModal.errorCount': {
    one: ' ({count} ошибка)',
    few: ' ({count} ошибки)',
    many: ' ({count} ошибок)',
    other: ' ({count} ошибки)',
  },
  'chapters.importModal.off': 'выкл.',
  'command.enable': 'Включить для текущей заметки',
  'command.disable': 'Выключить для текущей заметки',
  'command.toggle': 'Переключить для текущей заметки',
  'export.format.json': 'JSON',
  'view.warningAt': '{code} на позиции {offset}',
  'diagnostics.entry': '{location}: {explanation} [{code}]\n{source}',
  'ui.segmentPlayEdit': 'Воспроизвести или редактировать сегмент на {time}',
  'ui.segmentEdit': 'Редактировать сегмент на {time}',
  'timestampAppearance.round': '( )',
  'timestampAppearance.square': '[ ]',
  'timestampAppearance.curly': '{ }',
  'timestampAppearance.angle': '< >',
  'timestampAppearance.delta': 'Δ',
  'timestampAppearance.duration': 'Д',
  'ui.literalFormatExample': 'm [минут] s [секунд]',
  'ui.actionWithHint': '{label} ({hint})',
} satisfies Locale;

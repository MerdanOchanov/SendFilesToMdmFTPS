# MDM XLSM CSV Uploader

Node.js-скрипт для интеграционного контура, где Excel-файлы `.xlsm` подключаются к MSSQL, макросами формируют `.csv`, а затем CSV-файлы отправляются в MDM endpoint через HTTP multipart upload.

## Назначение

Проект закрывает последний шаг выгрузки:

1. Открывает все `.xlsm` файлы из рабочей директории.
2. Даёт Excel-макросам время сформировать `.csv`.
3. Проверяет доступность MDM endpoint.
4. Отправляет найденные `.csv` файлы в MDM.
5. Пишет журнал выполнения в локальный log-файл.

## Состав

| Файл | Назначение |
|---|---|
| `send.js` | Основной скрипт запуска XLSM и отправки CSV |
| `.env.example` | Шаблон локальной конфигурации без секретов |
| `.gitignore` | Исключает секреты, зависимости и генерируемые файлы |
| `package.json` | Метаданные проекта и npm scripts |
| `docs/INTEGRATION.md` | Детали интеграционного потока и граничные случаи |
| `SECURITY.md` | Чеклист перед публикацией и правила работы с секретами |

## Требования

| Компонент | Версия / условие |
|---|---|
| Windows | Требуется для запуска `.xlsm` через `cmd /c start` |
| Node.js | 18+ |
| Microsoft Excel | Нужен для выполнения макросов в `.xlsm` |
| Доступ к MSSQL | Настраивается внутри самих `.xlsm` файлов |
| Доступ к MDM endpoint | Через `MDM_HEALTHCHECK_URL` и `MDM_UPLOAD_URL` |

## Настройка

1. Установить зависимости:

```powershell
npm install
```

2. Создать локальный `.env` на основе примера:

```powershell
Copy-Item .env.example .env
```

3. Заполнить реальные параметры:

```env
REPORTS_DIR=C:/Reports/MdmUpload
LOG_FILE=C:/Reports/MdmUpload/logs.txt
MDM_HEALTHCHECK_URL=https://mdm.example.com/
MDM_UPLOAD_URL=https://mdm.example.com/upload/auto
MDM_UPLOAD_LOGIN=replace-me
MDM_UPLOAD_PASSWORD=replace-me
XLSM_WAIT_MS=5000
PING_INTERVAL_MS=5000
PING_MAX_ATTEMPTS=120
```

## Запуск

```powershell
npm start
```

Без npm:

```powershell
node send.js
```

Проверка синтаксиса:

```powershell
npm run check
```

## Конфигурация

| Переменная | Обязательная | Значение |
|---|---:|---|
| `REPORTS_DIR` | Нет | Директория с `.xlsm` и `.csv`; по умолчанию `C:/Reports/MdmUpload` |
| `LOG_FILE` | Нет | Путь к log-файлу; по умолчанию `C:/Reports/MdmUpload/logs.txt` |
| `MDM_HEALTHCHECK_URL` | Да | URL для проверки доступности MDM |
| `MDM_UPLOAD_URL` | Да | URL загрузки CSV |
| `MDM_UPLOAD_LOGIN` | Да | Логин для загрузки |
| `MDM_UPLOAD_PASSWORD` | Да | Пароль для загрузки |
| `XLSM_WAIT_MS` | Нет | Пауза после открытия каждого `.xlsm` |
| `PING_INTERVAL_MS` | Нет | Пауза между проверками доступности MDM |
| `PING_MAX_ATTEMPTS` | Нет | Максимальное число попыток проверки MDM |

## Поток данных

```mermaid
flowchart LR
    MSSQL[(MSSQL)] --> XLSM[Excel XLSM macros]
    XLSM --> CSV[Generated CSV files]
    CSV --> Node[send.js]
    Node --> MDM[MDM upload endpoint]
    Node --> Log[Local logs]
```

## Публикация в GitHub

Перед публикацией проверь:

1. В репозиторий не попал `.env`.
2. В репозиторий не попали реальные `.xlsm`, `.csv`, `.xlsx`, `.xls`.
3. В `send.js` нет реальных URL, логинов, паролей и локальных путей клиента.
4. История Git не содержит удалённых секретов. Если секреты уже были закоммичены, их нужно удалить из истории и перевыпустить пароли.

Дополнительный чеклист: [`SECURITY.md`](SECURITY.md).

## Ограничения

Скрипт не управляет логикой макросов и подключением XLSM к MSSQL. Эта часть остаётся внутри Excel-файлов и должна документироваться отдельно, если сами шаблоны XLSM будут публиковаться.

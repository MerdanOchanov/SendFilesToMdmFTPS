# Integration Notes

## Текущий поток

```mermaid
sequenceDiagram
    participant Task as Windows Task Scheduler
    participant Node as send.js
    participant Excel as Excel XLSM
    participant MSSQL as MSSQL
    participant CSV as CSV folder
    participant MDM as MDM HTTP endpoint

    Task->>Node: node send.js
    Node->>Excel: open *.xlsm
    Excel->>MSSQL: read source data
    Excel->>CSV: write *.csv
    Node->>MDM: GET healthcheck URL
    Node->>MDM: POST multipart/form-data
```

## Важное уточнение по протоколу

В текущей реализации отправка выполняется не через FTPS-протокол, а через HTTP `POST multipart/form-data`. Название папки проекта может остаться историческим, но публичная документация описывает фактическое поведение кода.

## Входные данные

| Источник | Описание |
|---|---|
| `.xlsm` | Excel-файлы с макросами и подключениями к MSSQL |
| MSSQL | Источник данных для выгрузки |
| `.env` | Локальная конфигурация MDM endpoint и путей |

## Выходные данные

| Результат | Описание |
|---|---|
| `.csv` | Файлы, созданные макросами Excel |
| HTTP upload | Передача CSV в MDM |
| `logs.txt` | Локальный журнал выполнения |

## Граничные случаи

| Сценарий | Поведение |
|---|---|
| Нет `REPORTS_DIR` | Скрипт завершится с ошибкой |
| MDM недоступен | Скрипт повторяет healthcheck до `PING_MAX_ATTEMPTS` |
| Один CSV не отправился | Ошибка пишется в log, остальные CSV продолжают обрабатываться |
| Нет `.xlsm` | Скрипт сразу переходит к поиску `.csv` |
| Нет `.csv` | Скрипт завершится без отправки файлов |

## Зависимости вне репозитория

| Зависимость | Где настраивается |
|---|---|
| MSSQL connection strings | Внутри XLSM / Excel connections |
| VBA macro logic | Внутри XLSM |
| MDM credentials | В локальном `.env` |
| Планировщик запуска | Windows Task Scheduler или другой внешний scheduler |

# Task Manager

Учебное Fullstack-приложение для управления задачами. Проект использует React + JavaScript на frontend, Node.js + Express на backend, PostgreSQL для хранения данных и Python для экспорта задач в CSV.

## Возможности

- создание задачи с названием и описанием;
- просмотр списка задач и даты создания;
- изменение статуса: `new`, `in_progress`, `done`;
- удаление задачи;
- автоматическое обновление CSV-файла после создания задачи, изменения статуса или удаления;
- ручной экспорт всех задач из PostgreSQL с помощью Python.

## Структура проекта

```text
task-manager/
├── backend/              # REST API на Node.js + Express
├── frontend/             # интерфейс React + Vite
├── database/schema.sql   # таблица PostgreSQL
└── python/               # CSV-экспорт
```

## Требования

- Node.js 18 или новее и npm;
- PostgreSQL 14 или новее;
- Python 3.10 или новее (для дополнительного задания);
- Git.

## 1. Клонирование проекта

```bash
git clone https://github.com/fsdfsdfsdg/task-manager.git
cd task-manager
```

## 2. Создание базы данных

Создайте базу данных с именем `task_manager`. Например, через `psql`:

```sql
CREATE DATABASE task_manager;
```

Затем выполните SQL-файл из корня проекта:

```bash
psql -U postgres -d task_manager -f database/schema.sql
```

В Windows можно открыть SQL Shell (psql), подключиться к базе `task_manager` и выполнить содержимое файла `database/schema.sql` через pgAdmin Query Tool.

## 3. Настройка и запуск backend

Откройте терминал в каталоге `backend`:

```bash
cd backend
npm install
```

Скопируйте `.env.example` в `.env` и укажите параметры подключения к PostgreSQL. Например:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=task_manager
DB_USER=postgres
DB_PASSWORD=ваш_пароль
PORT=5000
```

Запустите сервер:

```bash
npm run dev
```

API будет доступно по адресу `http://localhost:5000`. Проверить соединение с базой можно по адресу `http://localhost:5000/health`.

Для запуска автоматических тестов backend выполните `npm test` в каталоге `backend`.

## 4. Настройка и запуск frontend

Откройте **второй** терминал в каталоге `frontend`:

```bash
cd frontend
npm install
```

Скопируйте `.env.example` в `.env` (при стандартных настройках менять значение не требуется):

```env
VITE_API_URL=http://localhost:5000
```

Запустите frontend:

```bash
npm run dev
```

Vite покажет локальный адрес приложения, обычно `http://localhost:5173`. Откройте его в браузере. Backend и PostgreSQL должны быть запущены.

## 5. Python: экспорт задач в CSV

Откройте **третий** терминал:

```bash
cd python
python -m venv .venv
```

Активируйте виртуальное окружение:

- Windows PowerShell: `.venv\Scripts\Activate.ps1`
- Windows CMD: `.venv\Scripts\activate.bat`
- macOS / Linux: `source .venv/bin/activate`

Установите зависимости:

```bash
pip install -r requirements.txt
```

Скопируйте `python/.env.example` в `python/.env` и укажите те же параметры PostgreSQL, что и для backend. Запустите:

```bash
python export_tasks.py
```

После успешного выполнения файл `python/tasks_export.csv` появится в каталоге `python`. Он открывается в Excel и других программах для работы с таблицами. Кроме того, backend автоматически перезаписывает этот CSV после создания, изменения статуса или удаления задачи.

## REST API

Все запросы отправляются на `http://localhost:5000`.

| Метод | Маршрут | Назначение | Тело запроса |
|---|---|---|---|
| `GET` | `/tasks` | Получить все задачи | — |
| `POST` | `/tasks` | Создать задачу | `{"title":"Изучить React","description":"Пройти базовый курс"}` |
| `PUT` | `/tasks/:id` | Изменить статус | `{"status":"in_progress"}` |
| `DELETE` | `/tasks/:id` | Удалить задачу | — |

Допустимые значения `status`: `new`, `in_progress`, `done`. Новая задача автоматически получает статус `new`, а поле `created_at` заполняется базой данных.

### Автоматическое обновление CSV

После успешного создания задачи (`POST`), изменения её статуса (`PUT`) или удаления (`DELETE`) backend формирует актуальный список задач и обновляет `python/tasks_export.csv`. Экспорт записывается во временный файл и затем атомарно заменяет предыдущий CSV. Ошибка экспорта записывается в журнал backend и не отменяет успешно выполненную операцию с задачей.

Пример создания задачи через curl:

```bash
curl -X POST http://localhost:5000/tasks \\
  -H "Content-Type: application/json" \\
  -d '{"title":"Изучить React","description":"Пройти базовый курс"}'
```

## 6. Загрузка на GitHub

Создайте пустой репозиторий на GitHub, затем из корневого каталога проекта выполните:

```bash
git init
git add .
git commit -m "Initial Task Manager project"
git branch -M main
git remote add origin https://github.com/fsdfsdfsdg/task-manager.git
git push -u origin main
```

Не добавляйте в Git файлы `.env`, пароли и другие секреты. Для этого настроен `.gitignore`; в репозитории остаются только безопасные файлы `.env.example`.

## Примечания

- Для простоты приложение использует CORS без ограничения origin. Для публичного развёртывания настройте разрешённые домены, HTTPS и хранение секретов.
- Перед запуском backend таблица `tasks` должна быть создана в PostgreSQL.
- CSV-файл можно обновить вручную через `python export_tasks.py`; backend также обновляет его после операций с задачами.
- Если `tasks_export.csv` открыт в Excel и файл заблокирован, закройте его, чтобы экспорт мог заменить файл.

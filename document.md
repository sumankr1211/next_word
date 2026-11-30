# Next-Word Predictor (`next_word`)

A full-stack bigram language model web application that trains on user-uploaded `.txt` files, persists word transitions in a MySQL database, and delivers real-time next-word predictions and automated sentence generation through a web interface.

---

## Architecture & Directory Structure

Based on the module imports and asset references across the codebase, the project is organized into a Python backend package (`db_action`), static frontend assets (`static/`), and HTML templates:

```text
next_word/
├── db_action/
│   ├── init_mysql.py      # MySQL connection & buffered cursor initialization
│   ├── init_table.py      # Database schema creation & seed record setup
│   ├── learning.py        # Word & bigram frequency insertion/upsert logic
│   ├── predict.py         # Prefix matching, next-word lookup, and sentence generation
│   └── train_mysql.py     # UTF-8 text parsing and sequential corpus ingestion
├── static/
│   ├── script.js          # Real-time inference UI logic & multi-file upload handler
│   ├── style.css          # Dark-mode split-panel dashboard styling
│   ├── think_script.js    # Standalone sentence generation client logic
│   └── think_style.css    # Light-mode card layout for sentence generation UI
└── templates/
    └── index.html         # Main split-panel web interface

```

---

## Database Schema

The application stores vocabulary frequencies and directed bigram transitions across two relational tables in the `prediction_database` MySQL schema.

### 1. `word` Table

Stores unique tokens (capped at 30 characters) and their total corpus occurrence counts.

| Column | Type | Constraints / Indexes | Description |
| --- | --- | --- | --- |
| `id` | `INT` | `PRIMARY KEY`, `AUTO_INCREMENT` | Unique identifier for the token (`id = 1` is seeded as `' '`) |
| `word` | `VARCHAR(30)` | `INDEX (word)` | The vocabulary token string |
| `count` | `INT` | — | Total frequency of the token across ingested files

 |

### 2. `next_word` Table

Models directed edges $(w_{t-1} \rightarrow w_t)$ between consecutive tokens.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| `prev_id` | `INT` | `PRIMARY KEY`, `FOREIGN KEY -> word(id) ON DELETE CASCADE` | ID of the preceding word ($w_{t-1}$) |
| `current_id` | `INT` | `PRIMARY KEY`, `FOREIGN KEY -> word(id) ON DELETE CASCADE` | ID of the following word ($w_t$) |
| `count` | `INT` | — | Number of times `current_id` immediately followed `prev_id`

 |

---

## Backend Module Reference (`db_action`)

### `init_mysql.py`

Establishes the global database connection (`mydb`) and buffered cursor (`my_cursor`) using `mysql.connector`.

* **`init_mysql()`**: Connects to `prediction_database` using credentials defined in the `config` dictionary (`user`, `password`, `host`, `database`).



### `init_table.py`

Initializes the database tables if they do not already exist.

* **`init_table()`**: Executes `CREATE TABLE IF NOT EXISTS` statements for `word` and `next_word`, and seeds `word` with `(id=1, word=' ', count=1)` to represent sentence/file boundaries.



### `learning.py`

Handles vocabulary registration and bigram transition counting.

* **`insert_word(prev_word: str, current_word: str) -> None`**:
1. Checks if `prev_word` and `current_word` exist in `word`; inserts any missing token with `count = 1` (or increments on duplicate key).


2. Resolves primary keys (`id_prev`, `id_current`) for both tokens.


3. Upserts `(id_prev, id_current)` into `next_word`, incrementing `count` on conflict, and commits the transaction.





### `train_mysql.py`

Processes uploaded text streams into sequential word pairs.

* **`train_mysql_txt(file)`**: Decodes the incoming binary file stream as `utf-8`, tokenizes via whitespace splitting (`text.split()`), skips tokens longer than 30 characters to match the `VARCHAR(30)` column limit, and feeds consecutive `(prev_word, current_word)` pairs into `learn.insert_word()`.



### `predict.py`

Executes SQL lookups for prefix autocomplete, bigram next-word inference, and Markov chain sentence generation.

* **`find_word_match(w)`**: Queries `word` using `LIKE 'w%'` and returns a dictionary `{word: count}` of up to 5 matching tokens.


* **`predict_next_word(prev_word, current_word)`**:
* If `prev_word == " "`, delegates to `find_word_match(current_word)` for initial-word prefix completion.


* Otherwise, resolves `prev_word` to its `id` and joins `next_word` with `word` to return the top 5 most frequent subsequent words ordered by `next_word.count DESC`.




* **`predict_sentence(word1, word2)`**: Generates a 50-word continuation starting from `(word1, word2)` by iteratively querying `predict_next_word()` and sampling uniformly at random (`random.randint`) among the top-5 candidates at each step.



---

## Frontend & API Endpoints

The frontend communicates with the Python web server (e.g., Flask) via three JSON/FormData endpoints:

| Endpoint | Method | Request Payload | Response | Consumer |
| --- | --- | --- | --- | --- |
| `/upload` | `POST` | `multipart/form-data` (`text_file`) | JSON status/error message | `script.js`

 |
| `/predict` | `POST` | `{"current_word": str, "previous_word": str}` | `{"word": count, ...}` (Top 5) | `script.js`

 |
| `/predict_sentence` | `POST` | `{"word": str}` | `{"sentence": str}` | `think_script.js`

 |

### UI Components

* **Main Split-Panel Interface (`index.html`, `style.css`, `script.js`)**:
* **Left Panel (Training Source)**: Supports sequential multi-file `.txt` uploads (`<input type="file" accept=".txt" multiple>`), displays upload status badges, and provides placeholders for corpus statistics (`Total Words`, `Unique N-Grams`).


* **Right Panel (Real-Time Inference)**: Debounces keystrokes by `300ms`, detects whether the user is mid-word or starting a new word after a trailing space, and renders clickable `.prediction-chip` buttons displaying each predicted word alongside its frequency count.




* **Sentence Generator View (`think_script.js`, `think_style.css`)**:
* Provides a clean form input (`#wordForm`) that submits a seed word to `/predict_sentence` (with a toggleable `USE_MOCK_BACKEND` mode for offline UI testing) and renders the generated output block.





---

## Setup & Usage

1. **Configure MySQL**:
Create a database named `prediction_database` and update the credentials in `db_action/init_mysql.py`:


```python
config = {
    'user': 'your_mysql_user',
    'password': 'your_mysql_password',
    'host': 'localhost',
    'database': 'prediction_database'
}

```


2. **Install Dependencies**:
```bash
pip install mysql-connector-python flask

```


3. **Initialize Database & Run Server**:
Ensure your web server entry point calls `init_mysql()` followed by `init_table()` on startup, routes `/upload`, `/predict`, and `/predict_sentence` to `train_mysql_txt`, `predict_next_word`, and `predict_sentence` respectively, and serves `index.html`.



---

## Known Limitations & Code Notes

* **Context Window**: `predict_next_word()` currently queries transitions using only `prev_word` (`prev_id`), ignoring `current_word` when `prev_word != " "` (mid-word prefix filtering after a preceding word is not yet applied in the SQL `WHERE` clause).


* **Frontend Interactivity**: In `index.html` / `script.js`, event listeners for clicking `.prediction-chip` buttons to append words, the `#clear-text` button, drag-and-drop file handlers on `#drop-zone`, and dynamic updates to `#stat-words` / `#stat-ngrams` are styled in CSS/HTML and ready to be wired up.


* **Server Entry Point**: The main Flask/FastAPI application file (e.g., `app.py`) that binds the HTTP routes to `db_action` functions is not included in the uploaded files.

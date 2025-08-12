# MySQL Access Server

A Node.js server that provides HTTP access to MySQL database operations via POST requests.

## Features

- HTTP server running on localhost:3000
- Accepts MySQL commands via HTTP headers
- Connects to MySQL with specified credentials
- Returns query results in JSON format
- Connection pooling for better performance
- Comprehensive error handling
- Health check and connection test endpoints

## Installation

1. Install dependencies:
```bash
npm install
```

2. Make sure your MySQL server is running with the following configuration:
   - Host: localhost
   - Username: testuser
   - Password: password
   - Database: purchase_entry

## Usage

### Start the Server

```bash
npm start
```

Or for development with auto-restart:
```bash
npm run dev
```

### API Endpoints

#### POST / - Execute MySQL Command

Send a POST request with the MySQL command in the header:

**Headers:**
- `mysql-command` or `x-mysql-command`: The MySQL query to execute

**Example using curl:**

```bash
# SELECT query
curl -X POST http://localhost:3000 \
  -H "mysql-command: SELECT * FROM users LIMIT 5"

# INSERT query
curl -X POST http://localhost:3000 \
  -H "mysql-command: INSERT INTO users (name, email) VALUES ('John Doe', 'john@example.com')"

# UPDATE query
curl -X POST http://localhost:3000 \
  -H "mysql-command: UPDATE users SET name='Jane Doe' WHERE id=1"

# DELETE query
curl -X POST http://localhost:3000 \
  -H "mysql-command: DELETE FROM users WHERE id=1"
```

**Example using JavaScript fetch:**

```javascript
fetch('http://localhost:3000', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'mysql-command': 'SELECT * FROM users'
  }
})
.then(response => response.json())
.then(data => console.log(data))
.catch(error => console.error('Error:', error));
```

#### GET /health - Health Check

Check if the server is running:

```bash
curl http://localhost:3000/health
```

#### GET /test-connection - Test Database Connection

Test the MySQL database connection:

```bash
curl http://localhost:3000/test-connection
```

## Response Format

### Success Response

```json
{
  "success": true,
  "query": "SELECT * FROM users",
  "result": {
    "success": true,
    "data": [...],
    "fields": [...],
    "affectedRows": 0,
    "insertId": 0
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": "Query execution failed",
  "details": "Table 'purchase_entry.nonexistent' doesn't exist",
  "sqlMessage": "Table 'purchase_entry.nonexistent' doesn't exist",
  "code": "ER_NO_SUCH_TABLE",
  "query": "SELECT * FROM nonexistent"
}
```

## Database Configuration

The server connects to MySQL with these default settings:

- **Host:** localhost
- **User:** testuser
- **Password:** password
- **Database:** purchase_entry

To change these settings, modify the `dbConfig` object in `server.js`.

## Security Notes

⚠️ **Warning:** This server executes raw SQL commands without sanitization. It should only be used in trusted environments for development or internal tools. Never expose this server to the public internet or untrusted users.

## Error Handling

The server includes comprehensive error handling for:
- Missing MySQL command headers
- Database connection failures
- SQL syntax errors
- Query execution errors
- Network timeouts

## Dependencies

- **express**: Web framework for Node.js
- **mysql**: MySQL client for Node.js
- **cors**: Cross-Origin Resource Sharing middleware
- **nodemon**: Development dependency for auto-restart



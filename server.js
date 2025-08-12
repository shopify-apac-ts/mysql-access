const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// MySQL connection configuration
const dbConfig = {
  host: '127.0.0.1', // Use IPv4 explicitly instead of 'localhost'
  port: 3306,
  user: 'testuser',
  password: 'password',
  database: 'purchase_entry',
//  acquireTimeout: 60000,
//  timeout: 60000,
//  reconnect: true,
  multipleStatements: false,
  charset: 'utf8mb4', // Support full Unicode including emojis
  collation: 'utf8mb4_unicode_ci'
};

// Create MySQL connection pool for better performance
const pool = mysql.createPool(dbConfig);

// Function to execute MySQL query
function executeQuery(query, params = []) {
  return new Promise((resolve, reject) => {
    pool.getConnection((err, connection) => {
      if (err) {
        console.error('Database connection failed:', err);
        reject({
          error: 'Database connection failed',
          details: err.message
        });
        return;
      }
      console.log('Database connection successful');

      connection.query(query, params, (error, results, fields) => {
        connection.release(); // Always release the connection back to the pool
        
        if (error) {
          console.error('Query execution failed:', error);
          reject({
            error: 'Query execution failed',
            details: error.message,
            sqlMessage: error.sqlMessage,
            code: error.code
          });
          return;
        }
        
        console.log('Query executed successfully, rows returned:', Array.isArray(results) ? results.length : 'N/A');
        
        resolve({
          success: true,
          data: results,
          fields: fields,
          affectedRows: results.affectedRows || 0,
          insertId: results.insertId || 0
        });
      });
    });
  });
}

// POST endpoint to handle MySQL commands
app.post('/', async (req, res) => {
  try {
    // Extract MySQL command from headers
    const mysqlCommand = req.headers['mysql-command'] || req.headers['x-mysql-command'];
    
    if (!mysqlCommand) {
      return res.status(400).json({
        error: 'Missing MySQL command',
        message: 'Please provide MySQL command in "mysql-command" or "x-mysql-command" header'
      });
    }

    let finalQuery;
    let queryType = mysqlCommand.toUpperCase();

    console.log('Query type:', queryType);
    console.log('Request body:', req.body);
    // Handle new structured format for UPDATE, INSERT, and SELECT commands
    if ((queryType === 'UPDATE' || queryType === 'INSERT' || queryType === 'SELECT') && req.body && req.body.command) {
      if (queryType === 'UPDATE') {
        const { command, purchase_request_id, updateData, table } = req.body;
        
        if (!command || !purchase_request_id || !updateData) {
          return res.status(400).json({
            error: 'Invalid UPDATE request',
            message: 'For UPDATE commands, please provide command, purchase_request_id, and updateData in request body'
          });
        }

        console.log('Processing structured UPDATE command:', {
          command: command,
          purchase_request_id: purchase_request_id,
          updateData: updateData
        });

        finalQuery = command;
      } else if (queryType === 'INSERT') {
        const { command, action } = req.body;
        
        if (!command || !action) {
          return res.status(400).json({
            error: 'Invalid INSERT request',
            message: 'For INSERT commands, please provide command and action in request body'
          });
        }

        if (action !== 'insert') {
          return res.status(400).json({
            error: 'Invalid INSERT action',
            message: 'For INSERT commands, action must be "insert"'
          });
        }

        console.log('Processing structured INSERT command:', {
          command: command,
          action: action
        });

        finalQuery = command;
      } else if (queryType === 'SELECT') {
        const { command, action, table, columns, searchField, searchValue, searchType } = req.body;
        
        if (!command || !action) {
          return res.status(400).json({
            error: 'Invalid SELECT request',
            message: 'For SELECT commands, please provide command and action in request body'
          });
        }

        if (action !== 'select') {
            return res.status(400).json({
            error: 'Invalid SELECT action',
            message: 'For SELECT commands, action must be "select"'
          });
        }

        // For structured search commands, validate search parameters
        if (searchType === 'like' && (!searchField || searchValue === undefined)) {
          return res.status(400).json({
            error: 'Invalid LIKE search parameters',
            message: 'For LIKE searches, please provide searchField and searchValue'
          });
        }

        console.log('Processing structured SELECT command:', {
          command: command,
          action: action,
          table: table || 'not specified',
          columns: columns || 'not specified',
          searchField: searchField || 'not specified',
          searchValue: searchValue || 'not specified',
          searchType: searchType || 'not specified'
        });

        finalQuery = command;
      }
    } else {
      // Use the original behavior for all other commands (SELECT, etc.)
      finalQuery = mysqlCommand;
    }

    console.log('Executing MySQL command:', finalQuery);

    // Execute the MySQL command
    const result = await executeQuery(finalQuery);
    
    // Send back the result
    res.json({
      success: true,
      query: finalQuery,
      result: result,
      requestType: (queryType === 'UPDATE' || queryType === 'INSERT' || queryType === 'SELECT') && req.body && req.body.command ? 'structured' : 'legacy'
    });

  } catch (error) {
    console.error('Error processing request:', error);
    
    res.status(500).json({
      success: false,
      error: error.error || 'Internal server error',
      details: error.details || error.message,
      sqlMessage: error.sqlMessage,
      code: error.code,
      query: req.headers['mysql-command'] || req.headers['x-mysql-command']
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'MySQL Access Server is running',
    timestamp: new Date().toISOString()
  });
});

// Test database connection endpoint
app.get('/test-connection', async (req, res) => {
  try {
    const result = await executeQuery('SHOW DATABASES');
    res.json({
      status: 'Connected',
      message: 'Database connection successful',
      result: result
    });
  } catch (error) {
    res.status(500).json({
      status: 'Failed',
      message: 'Database connection failed',
      error: error
    });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log('Endpoints:');
  console.log('  POST / - Execute MySQL commands');
  console.log('    - Legacy: command in header (mysql-command)');
  console.log('    - Structured UPDATE: command, purchase_request_id, updateData in body');
  console.log('    - Structured INSERT: command, action in body');
  console.log('    - Structured SELECT: command, action, table, columns, searchField, searchValue, searchType in body');
//  console.log('  POST /sync-customer - Sync Shopify customer data to MySQL');
  console.log('  GET /health - Health check');
  console.log('  GET /test-connection - Test database connection');
  console.log('\nDatabase configuration:');
  console.log(`  Host: ${dbConfig.host}`);
  console.log(`  User: ${dbConfig.user}`);
  console.log(`  Database: ${dbConfig.database}`);
  console.log(`  Charset: ${dbConfig.charset} (Unicode support enabled)`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...');
  pool.end(() => {
    console.log('Database connection pool closed.');
    process.exit(0);
  });
});

require('dotenv').config();
const express = require('express');
const sql = require('mssql');

const app = express();
app.use(express.json());

const dbConfig = {
  server: process.env.DB_SERVER,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: { trustServerCertificate: true },
};

// GET all publishers
app.get('/publishers', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request().query('SELECT * FROM Publisher');
    res.json(result.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  } finally {
    if (connection) await connection.close();
  }
});

// GET one publisher
app.get('/publishers/:id', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('publisherId', sql.SmallInt, req.params.id)
      .query('SELECT * FROM Publisher WHERE PublisherID = @publisherId');
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Publisher not found' });
    }
    res.json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  } finally {
    if (connection) await connection.close();
  }
});

// POST a new publisher
app.post('/publishers', async (req, res) => {
  const { publisherId, name } = req.body;
  if (publisherId === undefined || !name) {
    return res.status(400).json({ error: 'publisherId and name are required' });
  }
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const exists = await connection.request()
      .input('publisherId', sql.SmallInt, publisherId)
      .query('SELECT 1 FROM Publisher WHERE PublisherID = @publisherId');
    if (exists.recordset.length > 0) {
      return res.status(409).json({ error: 'Publisher already exists' });
    }
    await connection.request()
      .input('publisherId', sql.SmallInt, publisherId)
      .input('name', sql.VarChar(50), name)
      .query('INSERT INTO Publisher (PublisherID, Name) VALUES (@publisherId, @name)');
    res.status(201).json(req.body);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  } finally {
    if (connection) await connection.close();
  }
});

// DELETE a publisher
app.delete('/publishers/:id', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('publisherId', sql.SmallInt, req.params.id)
      .query('DELETE FROM Publisher WHERE PublisherID = @publisherId');
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Publisher not found' });
    }
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  } finally {
    if (connection) await connection.close();
  }
});

app.listen(3000, (err) => {
  if (err) {
    console.error('Could not start server:', err.message);
    return;
  }
  console.log('Server running on port 3000');
});
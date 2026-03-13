
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(cors());
app.use(express.json());



const db = mysql.createPool({ 
  host: 'localhost',
  user: 'root',
  password: 'Conan0405@',
  database: 'GAMEGRAPH',
  
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});


(async () => {
    try {
        await db.promise().query('SELECT 1 + 1 AS solution');
        console.log('✅ Connected to MySQL Pool');
    } catch (err) {
        console.error('❌ MySQL connection error:', err);
    }
})();



app.post("/api/save-level", (req, res) => {
  const { userId, levelNumber, stars } = req.body;
  
  if (!userId || levelNumber === undefined || stars === undefined) {
    return res.status(400).json({ message: "Thiếu dữ liệu bắt buộc (userId, levelNumber, stars)" });
  }

  
  const sql = `
    INSERT INTO levels (user_id, level_number, stars, completion_date)
    VALUES (?, ?, ?, NOW())
    ON DUPLICATE KEY UPDATE
      stars = GREATEST(stars, VALUES(stars)); 
  `;

  db.query(sql, [userId, levelNumber, stars], (err, result) => {
    if (err) {
      console.error("Lỗi SQL khi lưu level:", err);
      return res.status(500).json({ message: "Lỗi máy chủ khi lưu level" });
    }
    
    
    const nextLevelToUnlock = levelNumber + 1;
    
    
    const unlockQuery = `
      UPDATE users 
      SET level = ? 
      WHERE id = ? AND level = ?
    `;

    db.query(unlockQuery, [nextLevelToUnlock, userId, levelNumber], (unlockErr, unlockResult) => {
      if (unlockErr) { 
          console.error("Lỗi SQL khi mở khóa level tiếp theo:", unlockErr);
          
      }

      
      res.json({ 
          success: true, 
          message: "Lưu level người chơi thành công",
          unlockedNextLevel: unlockResult.affectedRows > 0 ? nextLevelToUnlock : null 
      });
    });
  });
});


app.post("/api/get-level-status", (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ message: "Thiếu userId" });

  
  const userQuery = "SELECT level, avt FROM users WHERE id = ?";

  
  const levelQuery = "SELECT level_number, stars FROM levels WHERE user_id = ?";

  db.query(userQuery, [userId], (err, userResults) => {
    if (err) {
      console.error("Lỗi SQL khi lấy User:", err);
      return res.status(500).json({ message: "Lỗi máy chủ khi lấy User" });
    }
    if (userResults.length === 0) return res.status(404).json({ message: "Không tìm thấy User" });

    const { level: userCurrentLevel, avt: avatar } = userResults[0];

    
    db.query(levelQuery, [userId], (err, levelResults) => {
      if (err) {
        console.error("Lỗi SQL khi lấy Levels:", err);
        return res.status(500).json({ message: "Lỗi máy chủ khi lấy Levels" });
      }

      
      if (levelResults.length === 0) {
        const insertQuery = `
          INSERT INTO levels (user_id, level_number, stars, is_completed)
          VALUES (?, 1, 0, 0)
        `;
        db.query(insertQuery, [userId], (err2) => {
          if (err2) {
            console.error("Lỗi SQL khi thêm level mặc định:", err2);
            return res.status(500).json({ message: "Lỗi khi khởi tạo level đầu tiên" });
          }

          
          return res.json({
            currentLevel: userCurrentLevel || 1,
            avatar,
            completedLevels: [{ level_number: 1, stars: 0 }],
          });
        });
      } else {
        
        res.json({
          currentLevel: userCurrentLevel,
          avatar,
          completedLevels: levelResults,
        });
      }
    });
  });
});




app.post("/api/complete-level", (req, res) => {
    const { userId, levelNumber, stars, timeTaken, score } = req.body;
    if (!userId || !levelNumber || stars === undefined) return res.status(400).json({ message: "Thiếu thông tin màn chơi" });

    const level = parseInt(levelNumber);
    const starCount = parseInt(stars);

    
    const updateLevelQuery = `
        INSERT INTO levels (user_id, level_number, stars, is_completed)
        VALUES (?, ?, ?, 1)
        ON DUPLICATE KEY UPDATE
        stars = GREATEST(stars, ?), -- Chỉ cập nhật nếu số sao mới cao hơn
        is_completed = 1;   
    `;

    db.query(updateLevelQuery, [userId, level, starCount, starCount], (err) => {
        if (err) {
            console.error("Lỗi SQL khi cập nhật Levels:", err);
            return res.status(500).json({ message: "Lỗi máy chủ khi cập nhật Levels" });
        }

        
        
        const updateUserLevelQuery = `
            UPDATE users SET level = level + 1
            WHERE id = ? AND level = ?;
        `;
        db.query(updateUserLevelQuery, [userId, level], (err, result) => {
            if (err) {
                console.error("Lỗi SQL khi cập nhật User Level:", err);
                return res.status(500).json({ message: "Lỗi máy chủ khi cập nhật User Level" });
            }

            res.json({ 
                success: true, 
                message: "Cập nhật màn chơi và cấp độ thành công",
                levelAdvanced: result.affectedRows > 0 
            });
        });
    });
});


app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: 'Vui lòng nhập email và mật khẩu' });

  const query = 'SELECT * FROM users WHERE email = ? AND password_hash = ? LIMIT 1';
  db.query(query, [email, password], (err, results) => {
    if (err) return res.status(500).json({ message: err.message });
    if (results.length > 0) {
      const user = results[0];
      return res.json({
        message: 'Đăng nhập thành công',
        user: {
          id: user.id,
          name: user.username,
          email: user.email,
          avt: user.avt,
          role: user.role, 
        },
      });
    } else {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' });
    }
  });
});




app.post('/api/register', (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ message: 'Vui lòng nhập đầy đủ thông tin' });
  }

  
  const checkQuery = 'SELECT id FROM users WHERE email = ? LIMIT 1';
  db.query(checkQuery, [email], (err, results) => {
    if (err) {
      console.error('Lỗi kiểm tra email:', err);
      return res.status(500).json({ message: 'Lỗi máy chủ' });
    }

    if (results.length > 0) {
      return res.status(400).json({ message: 'Email này đã được đăng ký' });
    }

    
    const insertQuery = `
      INSERT INTO users (username, email, password_hash, role, level, wins, avt)
      VALUES (?, ?, ?, 'player', 1, 0, 1)
    `;

    db.query(insertQuery, [username, email, password], (err2, result) => {
      if (err2) {
        console.error('Lỗi khi đăng ký:', err2);
        return res.status(500).json({ message: 'Lỗi máy chủ khi đăng ký' });
      }

      res.json({
        success: true,
        message: 'Đăng ký thành công! Hãy đăng nhập để tiếp tục.',
        userId: result.insertId,
      });
    });
  });
});



app.post("/api/get-user", (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: "Thiếu email!" });

  const query = "SELECT * FROM users WHERE email = ? LIMIT 1";
  db.query(query, [email], (err, results) => {
    if (err) return res.status(500).json({ message: "Lỗi máy chủ!" });
    if (results.length === 0) return res.status(404).json({ message: "Không tìm thấy user!" });
    res.json({ user: results[0] });
  });
});


app.post("/api/update-avatar", (req, res) => {
  const { userId, avt } = req.body;
  if (!userId || !avt) return res.status(400).json({ message: "Thiếu userId hoặc avt" });

  const query = "UPDATE users SET avt = ? WHERE id = ?";
  db.query(query, [avt, userId], (err, result) => {
    if (err) return res.status(500).json({ message: "Lỗi khi cập nhật avatar" });
    if (result.affectedRows > 0) {
      return res.json({ success: true, message: "Cập nhật avatar thành công" });
    } else {
      return res.status(404).json({ success: false, message: "Không tìm thấy user" });
    }
  });
});





app.get('/api/leaderboards', (req, res) => {
  
  const query = `
SELECT u.id, u.username AS name, u.avt AS avatar, l.total_score AS score
FROM leaderboards l
JOIN users u ON l.user_id = u.id
ORDER BY l.total_score DESC
LIMIT 50
`; 
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ message: err.message });
    res.json(results);
  });
});


app.get("/api/game/:gameId/graph", async (req, res) => {
  const { gameId } = req.params;
  try {
    db.query("SELECT * FROM graphs WHERE id = ?", [gameId], (err, graphResult) => {
      if (err) return res.status(500).json({ message: err.message });
      if (graphResult.length === 0) return res.status(404).json({ message: "Không tìm thấy graph" });

      const graph = graphResult[0];
      
      db.query("SELECT * FROM graph_nodes WHERE graph_id = ?", [gameId], (err, nodes) => { 
        if (err) return res.status(500).json({ message: err.message });

        
        db.query("SELECT * FROM graph_edges WHERE graph_id = ?", [gameId], (err, edges) => {
          if (err) return res.status(500).json({ message: err.message });
          res.json({ graph, nodes, edges });
        });
      });
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});




const rooms = {};

io.on("connection", (socket) => {
  console.log("🔗 Client connected:", socket.id);

  
  socket.on("create-room", ({ roomId, user, numPlayers, numVertices, numEdges }) => {
    
    rooms[roomId] = {
      players: [{ id: socket.id, user, isHost: true, score: 0, finished: false }],
      numPlayers,
      numVertices, 
      numEdges,    
      shortestPath: null, 
      winnerId: null,
    };
    socket.join(roomId);
    socket.emit("room-created", { roomId, players: rooms[roomId].players });
  });

  
  socket.on("join-room", ({ roomId, user }) => {
    const room = rooms[roomId];
    if (!room) return socket.emit("roomError", "Phòng không tồn tại.");
    if (room.players.length >= room.numPlayers) return socket.emit("roomError", "Phòng đã đầy.");

    
    room.players.push({ id: socket.id, user, isHost: false, score: 0, finished: false });
    socket.join(roomId);
    socket.emit("room-joined", { players: room.players });
    
    socket.to(roomId).emit("player-joined", { players: room.players });
  });

  
  socket.on("sync-graph", ({ roomId, nodes, edges, shortest }) => {
    const room = rooms[roomId];
    if (!room) return;
    room.shortestPath = shortest; 

    
    io.to(roomId).emit("sync-graph", { nodes, edges, shortest });
  });

  
  socket.on("start-game", ({ roomId, numVertices, numEdges }) => {
    
    io.to(roomId).emit("start-game", { roomId, numVertices, numEdges });
  });


  
  socket.on("finish", ({ roomId, id }) => {
    const room = rooms[roomId];
    if (!room) return;

    const player = room.players.find(p => p.id === id);
    if (player && !player.finished) {
      player.finished = true;

      if (room.winnerId === null) {
        
        room.winnerId = id;
        
        
        io.to(roomId).emit("game-winner", { winnerId: id });
        console.log(`🏆 Winner in room ${roomId}: ${id}`);
      }

      
      io.to(roomId).emit("player-finished-update", { players: room.players });
    }
  });

  
  socket.on("restart-game", ({ roomId }) => {
    const room = rooms[roomId];
    if (!room) return;
    room.players.forEach(p => p.finished = false);
    room.winnerId = null; 
    
    
    io.to(roomId).emit("restart-game");
    io.to(roomId).emit("player-finished-update", { players: room.players });
  });

  
  socket.on("end-game", ({ roomId }) => {
    io.to(roomId).emit("end-game");
    delete rooms[roomId];
  });

  
  socket.on("leave-room", ({ roomId }) => {
    const room = rooms[roomId];
    if (!room) return;
    room.players = room.players.filter(p => p.id !== socket.id);
    socket.leave(roomId);
    
    if (room.players.length === 0) {
      delete rooms[roomId];
    } else {
      
      const newHost = room.players.find(p => p.isHost) || room.players[0];
      if (newHost) {
          newHost.isHost = true;
      }
      io.to(roomId).emit("player-left", { players: room.players });
    }
  });

  
  socket.on("disconnect", () => {
    for (const roomId in rooms) {
      const room = rooms[roomId];
      const player = room.players.find(p => p.id === socket.id);
      if (player) {
        room.players = room.players.filter(p => p.id !== socket.id);
        
        if (player.isHost && room.players.length > 0) {
            
            io.to(roomId).emit("end-game");
            delete rooms[roomId];
            return;
        }

        if (room.players.length === 0) {
            delete rooms[roomId];
        } else {
            io.to(roomId).emit("player-left", { players: room.players });
        }
        return; 
      }
    }
  });
});



app.post("/api/start-level", (req, res) => {
  const { userId, levelNumber } = req.body;
  if (!userId || !levelNumber) {
    return res.status(400).json({ message: "Thiếu userId hoặc levelNumber" });
  }

  const query = `
    INSERT INTO levels (user_id, level_number, stars, is_completed)
    VALUES (?, ?, 0, 0)
    ON DUPLICATE KEY UPDATE level_number = level_number;
  `;

  db.query(query, [userId, levelNumber], (err) => {
    if (err) {
      console.error("Lỗi SQL khi lưu level:", err);
      return res.status(500).json({ message: "Lỗi máy chủ khi lưu level" });
    }
    res.json({ success: true, message: "Lưu level người chơi thành công" });
  });
});




app.get("/api/admin/users", async (req, res) => {
  const [rows] = await db.promise().query("SELECT * FROM users");
  res.json(rows);
});







app.get("/api/admin/graphs", async (req, res) => {
  try {
    const [rows] = await db.promise().query("SELECT id, name, directed, weighted, created_at FROM graphs ORDER BY created_at DESC");
    res.json(rows);
  } catch (error) {
    console.error("Lỗi khi lấy danh sách đồ thị:", error);
    res.status(500).json({ message: "Lỗi máy chủ." });
  }
});


app.get("/api/admin/graphs/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const [graphRows] = await db.promise().query("SELECT * FROM graphs WHERE id = ?", [id]);
    if (graphRows.length === 0) return res.status(404).json({ message: "Đồ thị không tồn tại." });

    const [nodeRows] = await db.promise().query("SELECT id, label, pos_x, pos_y FROM graph_nodes WHERE graph_id = ?", [id]);
    const [edgeRows] = await db.promise().query("SELECT id, from_node, to_node, weight FROM graph_edges WHERE graph_id = ?", [id]);

    res.json({
      ...graphRows[0],
      nodes: nodeRows,
      edges: edgeRows
    });
  } catch (error) {
    console.error("Lỗi khi lấy chi tiết đồ thị:", error);
    res.status(500).json({ message: "Lỗi máy chủ." });
  }
});


app.delete("/api/admin/graphs/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await db.promise().query("DELETE FROM graphs WHERE id = ?", [id]);
    res.json({ message: "Xóa đồ thị thành công." });
  } catch (error) {
    console.error("Lỗi khi xóa đồ thị:", error);
    res.status(500).json({ message: "Lỗi máy chủ." });
  }
});



app.post("/api/admin/graphs", async (req, res) => {
  const { id, name, created_by, directed, weighted, nodes, edges } = req.body;
  
  const connection = await db.promise().getConnection(); 
  try {
    await connection.beginTransaction();
    let graphId;

    if (id) {
      
      await connection.execute(
        "UPDATE graphs SET name = ?, directed = ?, weighted = ? WHERE id = ?",
        [name, directed, weighted, id]
      );
      graphId = id;
      
      await connection.execute("DELETE FROM graph_edges WHERE graph_id = ?", [graphId]);
      await connection.execute("DELETE FROM graph_nodes WHERE graph_id = ?", [graphId]);
    } else {
      
      const [result] = await connection.execute(
        "INSERT INTO graphs (name, created_by, directed, weighted) VALUES (?, ?, ?, ?)",
        [name, created_by, directed, weighted]
      );
      graphId = result.insertId;
    }

    
    const nodeMap = {}; 
    for (const n of nodes) {
      const [nodeResult] = await connection.execute(
        "INSERT INTO graph_nodes (graph_id, label, pos_x, pos_y) VALUES (?, ?, ?, ?)",
        [graphId, n.label, n.x, n.y]
      );
      nodeMap[n.label] = nodeResult.insertId;
    }

    
    for (const e of edges) {
      const fromNodeId = nodeMap[e.from_label]; 
      const toNodeId = nodeMap[e.to_label];

      if (!fromNodeId || !toNodeId) {
        throw new Error(`Node label không hợp lệ: ${e.from_label} hoặc ${e.to_label}`);
      }

      await connection.execute(
        "INSERT INTO graph_edges (graph_id, from_node, to_node, weight) VALUES (?, ?, ?, ?)",
        [graphId, fromNodeId, toNodeId, e.weight]
      );
    }

    await connection.commit();
    res.json({ success: true, message: id ? "Cập nhật đồ thị thành công" : "Tạo đồ thị thành công", graphId });

  } catch (error) {
    await connection.rollback();
    console.error("Lỗi transaction tạo/cập nhật đồ thị:", error);
    res.status(500).json({ message: "Lỗi máy chủ khi xử lý đồ thị: " + error.message });
  } finally {
    
    connection.release(); 
  }
});



server.listen(3000, () => console.log("✅ Socket.IO + API server running on port 3000"));
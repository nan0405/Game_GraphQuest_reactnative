const express = require("express");
const router = express.Router();
const db = require("../db");

/**
 * POST /api/levels
 * Body: { user_id, level_number, stars, is_completed }
 */
router.post("/", async (req, res) => {
  const { user_id, level_number, stars = 0, is_completed = 0 } = req.body;

  if (!user_id || !level_number)
    return res.status(400).json({ error: "Thiếu user_id hoặc level_number" });

  try {
    // Nếu đã có thì update, chưa có thì insert
    const [existing] = await db.query(
      "SELECT * FROM levels WHERE user_id = ? AND level_number = ?",
      [user_id, level_number]
    );

    if (existing.length > 0) {
      await db.query(
        `UPDATE levels 
         SET stars = ?, is_completed = ?, completed_at = CURRENT_TIMESTAMP
         WHERE user_id = ? AND level_number = ?`,
        [stars, is_completed, user_id, level_number]
      );
      return res.json({ message: "Cập nhật tiến độ level thành công!" });
    } else {
      await db.query(
        `INSERT INTO levels (user_id, level_number, stars, is_completed)
         VALUES (?, ?, ?, ?)`,
        [user_id, level_number, stars, is_completed]
      );
      return res.json({ message: "Lưu tiến độ level mới thành công!" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server khi lưu level" });
  }
});

module.exports = router;

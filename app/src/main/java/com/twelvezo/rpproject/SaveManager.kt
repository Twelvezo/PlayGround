package com.twelvezo.rpproject

import android.content.Context

 data class SavedGame(
    val money: Int = 0, val fatigue: Int = 0, val health: Int = 100, val food: Int = 100, val water: Int = 100,
    val x: Float = GameConfig.SPAWN.x, val y: Float = GameConfig.SPAWN.y, val dirX: Float = 1f, val dirY: Float = 0f,
    val totalEarned: Int = 0, val earnedTask: Boolean = false, val ateTask: Boolean = false,
    val drankTask: Boolean = false, val sleptTask: Boolean = false, val shiftActive: Boolean = false,
    val shiftBoxes: Int = 0, val carriedBox: Boolean = false, val courierAddress: Int = 0,
    val courierDistance: Float = 0f, val gameOver: Boolean = false
)

class SaveManager(context: Context) {
    private val prefs = context.getSharedPreferences("rp_project_save", Context.MODE_PRIVATE)

    fun load(): SavedGame {
        if (prefs.getInt("version", 0) != 2) return SavedGame()
        return SavedGame(
            money = prefs.getInt("money", 0), fatigue = prefs.getInt("fatigue", 0), health = prefs.getInt("health", 100),
            food = prefs.getInt("food", 100), water = prefs.getInt("water", 100),
            x = prefs.getFloat("x", GameConfig.SPAWN.x), y = prefs.getFloat("y", GameConfig.SPAWN.y),
            dirX = prefs.getFloat("dirX", 1f), dirY = prefs.getFloat("dirY", 0f), totalEarned = prefs.getInt("totalEarned", 0),
            earnedTask = prefs.getBoolean("earnedTask", false), ateTask = prefs.getBoolean("ateTask", false),
            drankTask = prefs.getBoolean("drankTask", false), sleptTask = prefs.getBoolean("sleptTask", false),
            shiftActive = prefs.getBoolean("shiftActive", false), shiftBoxes = prefs.getInt("shiftBoxes", 0),
            carriedBox = prefs.getBoolean("carriedBox", false), courierAddress = prefs.getInt("courierAddress", 0),
            courierDistance = prefs.getFloat("courierDistance", 0f), gameOver = prefs.getBoolean("gameOver", false)
        )
    }

    fun save(game: SavedGame) {
        prefs.edit().putInt("version", 2).putInt("money", game.money).putInt("fatigue", game.fatigue)
            .putInt("health", game.health).putInt("food", game.food).putInt("water", game.water)
            .putFloat("x", game.x).putFloat("y", game.y).putFloat("dirX", game.dirX).putFloat("dirY", game.dirY)
            .putInt("totalEarned", game.totalEarned).putBoolean("earnedTask", game.earnedTask)
            .putBoolean("ateTask", game.ateTask).putBoolean("drankTask", game.drankTask).putBoolean("sleptTask", game.sleptTask)
            .putBoolean("shiftActive", game.shiftActive).putInt("shiftBoxes", game.shiftBoxes)
            .putBoolean("carriedBox", game.carriedBox).putInt("courierAddress", game.courierAddress)
            .putFloat("courierDistance", game.courierDistance).putBoolean("gameOver", game.gameOver).apply()
    }

    fun clear() { prefs.edit().clear().apply() }
}

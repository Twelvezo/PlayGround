package com.twelvezo.rpproject

import android.app.Application
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlin.math.ceil
import kotlin.math.hypot
import kotlin.math.sqrt
import kotlin.random.Random

class GameViewModel(application: Application) : AndroidViewModel(application) {
    private val saveManager = SaveManager(application)
    var game by androidx.compose.runtime.mutableStateOf(saveManager.load())
        private set
    var toast by androidx.compose.runtime.mutableStateOf<String?>(null)
        private set
    var interactionProgress by androidx.compose.runtime.mutableFloatStateOf(0f)
        private set
    var interactionLabel by androidx.compose.runtime.mutableStateOf<String?>(null)
        private set
    var tutorialDismissed by androidx.compose.runtime.mutableStateOf(false)
    val courierTarget: Marker? get() = CityMap.markers.firstOrNull { it.id == "address${game.courierAddress}" }

    private var running = false
    private var tickJob: Job? = null
    private var interactionJob: Job? = null
    private var toastJob: Job? = null
    private var currentInteraction: String? = null

    init { resumeGameplay() }

    fun save() = saveManager.save(game)

    fun pauseGameplay() {
        running = false
        tickJob?.cancel(); tickJob = null
        interactionJob?.cancel(); interactionJob = null
        currentInteraction = null
        interactionProgress = 0f
        interactionLabel = null
        save()
    }

    fun resumeGameplay() {
        if (running) return
        running = true
        tickJob = viewModelScope.launch {
            while (isActive) {
                delay(GameConfig.TICK_MS)
                if (!running || game.gameOver) continue
                val nextFood = (game.food - 1).coerceAtLeast(0)
                val nextWater = (game.water - 1).coerceAtLeast(0)
                val nextHealth = (game.health - if (nextFood == 0 || nextWater == 0) 5 else 0).coerceAtLeast(0)
                val nextFatigue = (game.fatigue + 1).coerceAtMost(100)
                game = game.copy(food = nextFood, water = nextWater, health = nextHealth, fatigue = nextFatigue, gameOver = nextHealth <= 0)
                save()
            }
        }
    }

    fun move(joyX: Float, joyY: Float, dt: Float) {
        if (game.gameOver || !running || (joyX == 0f && joyY == 0f)) {
            if (joyX == 0f && joyY == 0f) updateInteraction()
            return
        }
        val length = sqrt(joyX * joyX + joyY * joyY).coerceAtLeast(1f)
        val speedMultiplier = when {
            game.fatigue >= 90 -> 0.6f
            game.fatigue >= 70 -> 0.8f
            else -> 1f
        }
        val dx = joyX / length
        val dy = joyY / length
        game = game.copy(
            x = (game.x + dx * GameConfig.WALK_SPEED * speedMultiplier * dt).coerceIn(30f, GameConfig.WORLD_SIZE - 30f),
            y = (game.y + dy * GameConfig.WALK_SPEED * speedMultiplier * dt).coerceIn(30f, GameConfig.WORLD_SIZE - 30f),
            dirX = dx, dirY = dy
        )
        updateInteraction()
    }

    private fun near(id: String, radius: Float = 100f): Boolean {
        val p = CityMap.markers.firstOrNull { it.id == id }?.point ?: return false
        return hypot(game.x - p.x, game.y - p.y) <= radius
    }

    private fun updateInteraction() {
        val target = when {
            game.courierAddress != 0 -> "address${game.courierAddress}".takeIf { near(it) }
            game.shiftActive && game.carriedBox -> "loading".takeIf { near(it) }
            game.shiftActive -> "crates".takeIf { near(it) }
            else -> null
        }
        if (target == currentInteraction) return
        interactionJob?.cancel()
        currentInteraction = target
        interactionProgress = 0f
        interactionLabel = when (target) {
            "crates" -> "Поднимаем ящик…"
            "loading" -> "Сдаём ящик…"
            null -> null
            else -> "Передаём заказ…"
        }
        if (target == null || !running) return
        interactionJob = viewModelScope.launch {
            val duration = GameConfig.INTERACT_MS
            var elapsed = 0L
            while (elapsed < duration && currentInteraction == target && running && !game.gameOver) {
                delay(50L); elapsed += 50L
                interactionProgress = (elapsed.toFloat() / duration).coerceIn(0f, 1f)
            }
            if (currentInteraction == target && running && !game.gameOver) completeInteraction(target)
        }
    }

    private fun completeInteraction(target: String) {
        when (target) {
            "crates" -> if (game.shiftActive && !game.carriedBox) {
                game = game.copy(carriedBox = true); showToast("Ящик поднят")
            }
            "loading" -> if (game.shiftActive && game.carriedBox) {
                game = game.copy(carriedBox = false, shiftBoxes = game.shiftBoxes + 1)
                showToast("Ящик доставлен · +${GameConfig.SHIFT_PAY}₽ в конце смены")
            }
            else -> if (game.courierAddress != 0) {
                val reward = courierReward(game.courierDistance)
                game = game.copy(money = game.money + reward, totalEarned = game.totalEarned + reward, courierAddress = 0, courierDistance = 0f,
                    earnedTask = game.earnedTask || game.money + reward >= GameConfig.EARN_GOAL)
                showToast("Доставлено: +${reward}₽")
            }
        }
        save()
        currentInteraction = null; interactionProgress = 0f; interactionLabel = null
        interactionJob = null
    }

    fun interact(id: String) {
        if (game.gameOver) return
        when (id) {
            "shift" -> {
                if (game.shiftActive) {
                    val pay = game.shiftBoxes * GameConfig.SHIFT_PAY
                    game = game.copy(shiftActive = false, carriedBox = false, shiftBoxes = 0, money = game.money + pay,
                        totalEarned = game.totalEarned + pay, earnedTask = game.earnedTask || game.money + pay >= GameConfig.EARN_GOAL)
                    showToast("Смена завершена · +${pay}₽")
                } else {
                    game = game.copy(shiftActive = true, shiftBoxes = 0, carriedBox = false)
                    showToast("Смена началась")
                }
            }
            "orders" -> {
                if (game.courierAddress != 0) { showToast("Сначала завершите текущий заказ"); return }
                val address = Random.nextInt(1, 4)
                val target = CityMap.markers.first { it.id == "address$address" }.point
                val distance = hypot(target.x - game.x, target.y - game.y)
                game = game.copy(courierAddress = address, courierDistance = distance)
                showToast("Заказ принят · Адрес $address")
            }
            "food" -> buy(GameConfig.FOOD_PRICE, "Еда", "ateTask") {
                game.copy(money = game.money - GameConfig.FOOD_PRICE, food = (game.food + 30).coerceAtMost(100), ateTask = true)
            }
            "water" -> buy(GameConfig.WATER_PRICE, "Вода", "drankTask") {
                game.copy(money = game.money - GameConfig.WATER_PRICE, water = (game.water + 30).coerceAtMost(100), drankTask = true)
            }
            "sleep" -> buy(GameConfig.SLEEP_PRICE, "Сон", "sleptTask") {
                game.copy(money = game.money - GameConfig.SLEEP_PRICE, fatigue = 0, health = (game.health + 20).coerceAtMost(100), sleptTask = true)
            }
        }
        save()
        updateInteraction()
    }

    private fun buy(price: Int, title: String, flag: String, transaction: () -> SavedGame) {
        if (game.money < price) { showToast("Недостаточно денег"); return }
        game = transaction()
        showToast("Куплено: ${title.lowercase()}")
    }

    fun reset() {
        tickJob?.cancel(); interactionJob?.cancel(); toastJob?.cancel()
        saveManager.clear()
        game = SavedGame()
        tutorialDismissed = false
        toast = "Новая жизнь начинается"
        currentInteraction = null; interactionProgress = 0f; interactionLabel = null
        if (running) resumeGameplay()
        save()
    }

    private fun showToast(message: String) {
        toast = message
        toastJob?.cancel()
        toastJob = viewModelScope.launch { delay(1_800L); toast = null }
    }

    fun distanceTo(point: Point): Float = kotlin.math.sqrt((game.x - point.x).let { it * it } + (game.y - point.y).let { it * it })
    fun courierReward(distance: Float): Int = ceil(distance / 1000f).toInt().coerceAtLeast(1)
}

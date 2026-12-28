package com.twelvezo.rpproject

import androidx.compose.ui.graphics.Color
import kotlin.math.hypot

data class Point(val x: Float, val y: Float)
data class District(val name: String, val x: Float, val y: Float, val width: Float, val height: Float, val color: Color)
data class Building(val x: Float, val y: Float, val width: Float, val height: Float, val color: Color)
data class Marker(val id: String, val label: String, val point: Point, val color: Color)
data class CourierOrder(val address: Int, val distance: Float, val reward: Int)

object GameConfig {
    const val WORLD_SIZE = 4000f
    val SPAWN = Point(3000f, 1450f)
    const val WALK_SPEED = 185f
    const val TICK_MS = 6_000L
    const val INTERACT_MS = 2_000L
    const val SHIFT_PAY = 1
    const val SLEEP_PRICE = 10
    const val FOOD_PRICE = 5
    const val WATER_PRICE = 3
    const val EARN_GOAL = 20
    const val MILLION_GOAL = 1_000_000
}

object CityMap {
    val districts = listOf(
        District("Промзона", 180f, 180f, 1250f, 1120f, Color(0xFF6D7778)),
        District("Центр", 1550f, 250f, 1200f, 1050f, Color(0xFF7C8B83)),
        District("Жилой район", 2450f, 1600f, 1250f, 1050f, Color(0xFF758A78)),
        District("Вокзал", 650f, 2250f, 1350f, 950f, Color(0xFF8A8177)),
        District("Окраина", 2450f, 2750f, 1400f, 1100f, Color(0xFF667E6B))
    )

    // Three 150-unit roads: east-west, north-south, and the south boulevard.
    val roads = listOf(
        Road(horizontal = true, start = 0f, end = 4000f, center = 1450f),
        Road(horizontal = false, start = 0f, end = 4000f, center = 2050f),
        Road(horizontal = true, start = 0f, end = 4000f, center = 2750f)
    )
    data class Road(val horizontal: Boolean, val start: Float, val end: Float, val center: Float)

    val markers = listOf(
        Marker("shift", "Смена", Point(450f, 520f), Color(0xFFFFB74D)),
        Marker("crates", "Ящики", Point(820f, 900f), Color(0xFFD59A57)),
        Marker("loading", "Погрузка", Point(1280f, 520f), Color(0xFF68C5B4)),
        Marker("food", "Еда · ${GameConfig.FOOD_PRICE}₽", Point(2080f, 650f), Color(0xFFFF8A65)),
        Marker("water", "Вода · ${GameConfig.WATER_PRICE}₽", Point(2390f, 650f), Color(0xFF64B5F6)),
        Marker("orders", "Заказы", Point(1800f, 1050f), Color(0xFF80CBC4)),
        Marker("address1", "Адрес 1", Point(2800f, 880f), Color(0xFF9CCC65)),
        Marker("sleep", "Сон · ${GameConfig.SLEEP_PRICE}₽", Point(2950f, 1950f), Color(0xFF9575CD)),
        Marker("address2", "Адрес 2", Point(3500f, 2280f), Color(0xFF9CCC65)),
        Marker("address3", "Адрес 3", Point(3500f, 3300f), Color(0xFF9CCC65))
    )

    // Deterministic city blocks, intentionally inset from roads and service markers.
    val buildings: List<Building> = buildList {
        val blocks = listOf(
            Triple(220f, 220f, 4), Triple(1580f, 280f, 4), Triple(2600f, 180f, 4),
            Triple(220f, 1750f, 4), Triple(700f, 2300f, 4), Triple(2200f, 2180f, 4),
            Triple(2500f, 2880f, 4), Triple(1000f, 3100f, 3), Triple(1550f, 3200f, 3)
        )
        blocks.forEachIndexed { index, (sx, sy, columns) ->
            val rows = if (index >= 7) 2 else 3
            repeat(rows) { row -> repeat(columns) { col ->
                val x = sx + col * 190f
                val y = sy + row * 175f
                // Leave clear walk-up space around the markers and keep buildings off roads.
                val markerNear = markers.any { hypot(it.point.x - x, it.point.y - y) < 105f }
                val roadNear = roads.any { if (it.horizontal) kotlin.math.abs(y - it.center) < 125f else kotlin.math.abs(x - it.center) < 125f }
                if (!markerNear && !roadNear && x in 80f..3820f && y in 80f..3820f) {
                    val palette = listOf(Color(0xFFB7A58D), Color(0xFF9DAB9B), Color(0xFFC0B39E), Color(0xFF9D9F9A))
                    add(Building(x, y, 132f, 105f, palette[(row + col + index) % palette.size]))
                }
            } }
        }
    }

    val trees: List<Point> = buildList {
        for (row in 0..7) for (col in 0..7) {
            // Exclusively in the outskirts; keep the y=3350 alley clear.
            val x = 2630f + col * 155f + (row % 2) * 55f
            val y = 2870f + row * 145f
            if (kotlin.math.abs(y - 3350f) > 85f && markers.none { hypot(it.point.x - x, it.point.y - y) < 120f }) add(Point(x, y))
        }
    }

    fun districtAt(point: Point): String = districts.firstOrNull {
        point.x in it.x..(it.x + it.width) && point.y in it.y..(it.y + it.height)
    }?.name ?: "Окраина"
}

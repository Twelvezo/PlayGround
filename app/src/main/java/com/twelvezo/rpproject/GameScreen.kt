package com.twelvezo.rpproject

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.isActive
import kotlin.math.hypot
import kotlin.math.min
import kotlin.math.roundToInt

private val Panel = Color(0xE91A2521)
private val SoftText = Color(0xFFD8E1DB)
private val Lime = Color(0xFFB7F28B)

@Composable
fun GameScreen(vm: GameViewModel) {
    var joy by remember { mutableStateOf(Offset.Zero) }
    var showReset by remember { mutableStateOf(false) }
    val showGameOverState = remember(vm.game.gameOver) { mutableStateOf(vm.game.gameOver) }
    var showGameOver by showGameOverState

    LaunchedEffect(joy.x, joy.y, vm) {
        if (joy != Offset.Zero) {
            var previous = 0L
            while (isActive && joy != Offset.Zero && !vm.game.gameOver) {
                val now = androidx.compose.runtime.withFrameNanos { it }
                if (previous != 0L) vm.move(joy.x, joy.y, ((now - previous) / 1_000_000_000f).coerceAtMost(0.05f))
                previous = now
            }
        }
    }

    Box(Modifier.fillMaxSize().background(Color(0xFF34463D))) {
        World(vm, Modifier.fillMaxSize().clipToBounds())
        Column(Modifier.align(Alignment.TopCenter).fillMaxWidth().statusBarsPadding().padding(horizontal = 12.dp, vertical = 7.dp)) {
            Hud(vm, onReset = { showReset = true })
        }
        if (!vm.game.gameOver) {
            if (vm.interactionProgress > 0f) {
                Column(Modifier.align(Alignment.BottomStart).padding(start = 16.dp, bottom = 168.dp).width(180.dp)) {
                    Text(vm.interactionLabel.orEmpty(), color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                    LinearProgressIndicator(progress = { vm.interactionProgress }, modifier = Modifier.fillMaxWidth().height(6.dp).clip(CircleShape), color = Lime, trackColor = Color.White.copy(alpha = .3f))
                }
            }
            Joystick(Modifier.align(Alignment.BottomStart).padding(start = 16.dp, bottom = 18.dp).navigationBarsPadding()) { joy = it }
        }
        vm.toast?.let { message: String ->
            Text(message, Modifier.align(Alignment.BottomCenter).padding(bottom = 180.dp).navigationBarsPadding()
                .clip(RoundedCornerShape(14.dp)).background(Panel).border(1.dp, Color.White.copy(alpha = .12f), RoundedCornerShape(14.dp)).padding(horizontal = 16.dp, vertical = 10.dp),
                color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
        }
    }

    if (showReset) AlertDialog(onDismissRequest = { showReset = false }, title = { Text("Сбросить прогресс?") },
        text = { Text("День начнётся заново: деньги, показатели и задания будут сброшены.") },
        confirmButton = { TextButton(onClick = { vm.reset(); showReset = false }) { Text("Сбросить") } },
        dismissButton = { TextButton(onClick = { showReset = false }) { Text("Отмена") } })
    if (vm.game.gameOver && showGameOver) AlertDialog(onDismissRequest = {}, title = { Text("Вы обессилели") },
        text = { Text("Здоровье закончилось. Начните заново и следите за едой, водой и отдыхом.") },
        confirmButton = { TextButton(onClick = { vm.reset(); showGameOver = false }) { Text("Новая жизнь") } })
}

@Composable
private fun Hud(vm: GameViewModel, onReset: () -> Unit) {
    val game = vm.game
    Column(verticalArrangement = Arrangement.spacedBy(7.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(7.dp), verticalAlignment = Alignment.Top) {
            Column(Modifier.weight(1f).clip(RoundedCornerShape(17.dp)).background(Panel).padding(horizontal = 12.dp, vertical = 9.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(CityMap.districtAt(Point(game.x, game.y)).uppercase(), color = Lime, fontSize = 10.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                        Text("${game.money}₽", color = Color.White, fontSize = 24.sp, fontWeight = FontWeight.Black)
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text("ЦЕЛЬ · 1М", color = SoftText, fontSize = 9.sp, fontWeight = FontWeight.Bold)
                        Text("${formatMoney(game.totalEarned)} ₽", color = Lime, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                    }
                    Spacer(Modifier.width(8.dp))
                    TextButton(onClick = onReset, contentPadding = PaddingValues(0.dp), modifier = Modifier.size(36.dp)) { Text("↺", color = Color.White, fontSize = 24.sp) }
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    StatBar("Усталость", game.fatigue, Color(0xFFFFC46B), Modifier.weight(1f))
                    StatBar("Здоровье", game.health, Color(0xFFFF7272), Modifier.weight(1f))
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    StatBar("Еда", game.food, Color(0xFFFF986B), Modifier.weight(1f))
                    StatBar("Вода", game.water, Color(0xFF67C8FF), Modifier.weight(1f))
                }
            }
            Minimap(vm, Modifier.size(92.dp))
        }
        if (game.courierAddress != 0) {
            val target = vm.courierTarget
            val reward = vm.courierReward(game.courierDistance)
            if (target != null) Text("Курьер → Адрес ${game.courierAddress} • ${formatKm(game.courierDistance)} км • ${reward}₽",
                Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(Color(0xE52B5736)).padding(horizontal = 12.dp, vertical = 8.dp),
                color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
        }
        if (!vm.tutorialDismissed && !(game.earnedTask && game.ateTask && game.drankTask && game.sleptTask)) TutorialBlock(vm) { vm.tutorialDismissed = true }
        else if (game.shiftActive) Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(Panel).padding(horizontal = 12.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(if (game.carriedBox) "📦 Ящик у вас" else "Смена · ${game.shiftBoxes} ящиков", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
            Text("Итого ${game.shiftBoxes * GameConfig.SHIFT_PAY}₽", color = Lime, fontSize = 12.sp, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun StatBar(label: String, value: Int, color: Color, modifier: Modifier = Modifier) {
    Column(modifier) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(label, color = SoftText, fontSize = 9.sp); Text("$value", color = Color.White, fontSize = 9.sp, fontWeight = FontWeight.Bold)
        }
        LinearProgressIndicator(progress = { value / 100f }, modifier = Modifier.fillMaxWidth().height(4.dp).clip(CircleShape), color = color, trackColor = Color.White.copy(alpha = .16f))
    }
}

@Composable
private fun TutorialBlock(vm: GameViewModel, onClose: () -> Unit) {
    val g = vm.game
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(13.dp)).background(Color(0xE9233029)).padding(horizontal = 11.dp, vertical = 8.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("ПЕРВЫЙ ДЕНЬ", color = Lime, fontSize = 10.sp, fontWeight = FontWeight.Black, modifier = Modifier.weight(1f))
            TextButton(onClick = onClose, contentPadding = PaddingValues(0.dp), modifier = Modifier.height(24.dp)) { Text("Скрыть", color = SoftText, fontSize = 10.sp) }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            TaskCheck("20₽", g.earnedTask); TaskCheck("Поесть", g.ateTask); TaskCheck("Попить", g.drankTask); TaskCheck("Поспать", g.sleptTask)
        }
    }
}

@Composable
private fun TaskCheck(label: String, done: Boolean) {
    Text("${if (done) "✓" else "○"} $label", color = if (done) Lime else SoftText, fontSize = 10.sp, fontWeight = if (done) FontWeight.Bold else FontWeight.Normal)
}

@Composable
private fun Minimap(vm: GameViewModel, modifier: Modifier = Modifier) {
    val game = vm.game
    Canvas(modifier.clip(RoundedCornerShape(16.dp)).background(Color(0xE926342E)).border(1.dp, Color.White.copy(alpha = .2f), RoundedCornerShape(16.dp))) {
        val scale = size.width / GameConfig.WORLD_SIZE
        CityMap.districts.forEach { d -> drawRect(d.color.copy(alpha = .45f), Offset(d.x * scale, d.y * scale), androidx.compose.ui.geometry.Size(d.width * scale, d.height * scale)) }
        CityMap.roads.forEach { road ->
            if (road.horizontal) drawLine(Color(0xFFDFD4B8), Offset(0f, road.center * scale), Offset(size.width, road.center * scale), 3f)
            else drawLine(Color(0xFFDFD4B8), Offset(road.center * scale, 0f), Offset(road.center * scale, size.height), 3f)
        }
        vm.courierTarget?.let { drawCircle(Color(0xFF7EFF8A), 4.dp.toPx(), Offset(it.point.x * scale, it.point.y * scale)) }
        drawCircle(Color.White, 4.dp.toPx(), Offset(game.x * scale, game.y * scale))
        drawCircle(Color(0xFF1E342B), 2.dp.toPx(), Offset(game.x * scale, game.y * scale))
    }
}

private fun formatMoney(value: Int): String = String.format(java.util.Locale.US, "%,d", value)
private fun formatKm(distance: Float): String = String.format(java.util.Locale.US, "%.1f", distance / 1000f)

@Composable
private fun World(vm: GameViewModel, modifier: Modifier = Modifier) {
    val game = vm.game
    val dash = remember { PathEffect.dashPathEffect(floatArrayOf(18f, 18f), 0f) }
    val arrow = remember { Path().apply { moveTo(0f, 0f); lineTo(18f, -9f); lineTo(18f, 9f); close() } }
    val playerArrow = remember { Path().apply { moveTo(15f, 0f); lineTo(-8f, -7f); lineTo(-4f, 0f); lineTo(-8f, 7f); close() } }
    val density = LocalDensity.current.density
    Canvas(modifier.pointerInput(game.x, game.y) {
        detectTapGestures { tap ->
            val scale = min(size.width, size.height) / 1200f
            val dx = (tap.x - size.width / 2f) / scale
            val dy = (tap.y - size.height / 2f) / scale
            val worldTap = Point(game.x + dx, game.y + dy)
            CityMap.markers.minByOrNull { hypot(it.point.x - worldTap.x, it.point.y - worldTap.y) }
                ?.takeIf { hypot(it.point.x - worldTap.x, it.point.y - worldTap.y) < 105f }?.let { vm.interact(it.id) }
        }
    }) {
        val scale = min(size.width, size.height) / 1200f
        val center = Offset(size.width / 2f, size.height / 2f)
        fun screen(point: Point) = Offset(center.x + (point.x - game.x) * scale, center.y + (point.y - game.y) * scale)
        drawRect(Color(0xFF788B70))
        CityMap.districts.forEach { district ->
            val p = screen(Point(district.x, district.y))
            drawRect(district.color, p, androidx.compose.ui.geometry.Size(district.width * scale, district.height * scale))
            drawRect(Color.White.copy(alpha = .08f), p, androidx.compose.ui.geometry.Size(district.width * scale, district.height * scale), style = Stroke(1.2f * density))
        }
        // Quiet blocks and plazas ground the otherwise abstract city map.
        for (i in 0..5) {
            val x = 120f + i * 720f
            drawLine(Color.White.copy(alpha = .045f), screen(Point(x, 0f)), screen(Point(x, 4000f)), 1f)
        }
        CityMap.buildings.forEach { building ->
            val p = screen(Point(building.x, building.y))
            val rectSize = androidx.compose.ui.geometry.Size(building.width * scale, building.height * scale)
            drawRoundRect(Color(0x330D1914), Offset(p.x + 3f * density, p.y + 4f * density), rectSize, androidx.compose.ui.geometry.CornerRadius(4f * density))
            drawRoundRect(building.color, p, rectSize, androidx.compose.ui.geometry.CornerRadius(4f * density))
            drawRoundRect(Color.White.copy(alpha = .16f), p, rectSize, androidx.compose.ui.geometry.CornerRadius(4f * density), style = Stroke(1f * density))
        }
        CityMap.trees.forEach { tree ->
            val p = screen(tree)
            if (p.x in -20f..(size.width + 20f) && p.y in -20f..(size.height + 20f)) {
                drawCircle(Color(0xFF345D42), 8f * density, p + Offset(2f * density, 3f * density))
                drawCircle(Color(0xFF477C50), 7f * density, p)
                drawCircle(Color(0xFF6D9A5E), 3f * density, p + Offset(-2f * density, -2f * density))
            }
        }
        CityMap.roads.forEach { road ->
            if (road.horizontal) {
                val y = screen(Point(0f, road.center)).y
                drawLine(Color(0xFF414B48), Offset(0f, y), Offset(size.width, y), 150f * scale)
                drawLine(Color(0xFF9B9D91), Offset(0f, y), Offset(size.width, y), 94f * scale)
                drawLine(Color(0xFFE7C95B), Offset(0f, y), Offset(size.width, y), 3f * density, pathEffect = dash)
                drawRoadArrow(arrow, Color(0xFFF2F0E7), Offset(25f * density, y), false)
                drawRoadArrow(arrow, Color(0xFFF2F0E7), Offset(size.width - 25f * density, y), true)
            } else {
                val x = screen(Point(road.center, 0f)).x
                drawLine(Color(0xFF414B48), Offset(x, 0f), Offset(x, size.height), 150f * scale)
                drawLine(Color(0xFF9B9D91), Offset(x, 0f), Offset(x, size.height), 94f * scale)
                drawLine(Color(0xFFE7C95B), Offset(x, 0f), Offset(x, size.height), 3f * density, pathEffect = dash)
                drawRoadArrow(arrow, Color(0xFFF2F0E7), Offset(x, 25f * density), true, -90f)
                drawRoadArrow(arrow, Color(0xFFF2F0E7), Offset(x, size.height - 25f * density), false, 90f)
            }
        }

        // Native canvas text keeps map labels crisp without rebuilding composables for each marker.
        CityMap.markers.forEach { marker ->
            val p = screen(marker.point)
            if (p.x < -90f || p.x > size.width + 90f || p.y < -50f || p.y > size.height + 50f) return@forEach
            drawCircle(Color(0x44000000), 17f * density, p + Offset(0f, 2f * density))
            drawCircle(marker.color, 14f * density, p)
            drawCircle(Color.White.copy(alpha = .85f), 14f * density, p, style = Stroke(1.5f * density))
            val label = marker.label
            drawCircle(Color(0xD918231D), 8f * density, p + Offset(0f, 27f * density))
        }
        vm.courierTarget?.let { target ->
            val p = screen(target.point)
            if (p.x in 0f..size.width && p.y in 0f..size.height) {
                drawCircle(Color.White, 29f * density, p)
                drawCircle(Color(0xFF45D678), 25f * density, p)
                drawCircle(Color.White, 5f * density, p)
            } else {
                val edge = Offset(p.x.coerceIn(18f * density, size.width - 18f * density), p.y.coerceIn(18f * density, size.height - 18f * density))
                drawCircle(Color.White, 9f * density, edge)
                drawCircle(Color(0xFF45D678), 6f * density, edge)
            }
        }
        val player = screen(Point(game.x, game.y))
        if (game.carriedBox) drawCircle(Color(0xFFFFD54F), 7f * density, Offset(size.width - 20f * density, 20f * density))
        drawCircle(Color(0x55000000), 15f * density, player + Offset(1f * density, 2f * density))
        drawCircle(Color(0xFF1E2A26), 13f * density, player)
        drawCircle(Color(0xFF8DE6B2), 10f * density, player)
        val angle = Math.toDegrees(kotlin.math.atan2(game.dirY.toDouble(), game.dirX.toDouble())).toFloat()
        rotate(angle, player) {
            translate(player.x - 8f * density, player.y - 7f * density) {
                drawPath(playerArrow, Color(0xFF17362A))
            }
        }
    }
}

private fun androidx.compose.ui.graphics.drawscope.DrawScope.drawRoadArrow(path: Path, color: Color, point: Offset, reverse: Boolean, rotation: Float = 0f) {
    val degrees = rotation + if (reverse) 180f else 0f
    rotate(degrees, point) {
        translate(point.x - 9f, point.y - 9f) {
            drawPath(path, color)
        }
    }
}

@Composable
private fun Joystick(modifier: Modifier = Modifier, onChange: (Offset) -> Unit) {
    val latestOnChange by rememberUpdatedState(onChange)
    var direction by remember { mutableStateOf(Offset.Zero) }
    Box(modifier.size(150.dp).pointerInput(Unit) {
        fun update(finger: Offset) {
            val center = Offset(size.width / 2f, size.height / 2f)
            val radius = size.width * .38f
            var delta = finger - center
            val magnitude = hypot(delta.x, delta.y)
            if (magnitude > radius) delta = delta * (radius / magnitude)
            direction = Offset((delta.x / radius).coerceIn(-1f, 1f), (delta.y / radius).coerceIn(-1f, 1f))
            latestOnChange(direction)
        }
        detectDragGestures(onDragStart = { update(it) }, onDrag = { change, _ -> change.consume(); update(change.position) },
            onDragEnd = { direction = Offset.Zero; latestOnChange(Offset.Zero) }, onDragCancel = { direction = Offset.Zero; latestOnChange(Offset.Zero) })
    }) {
        Box(Modifier.fillMaxSize().clip(CircleShape).background(Color(0x66323D38)).border(1.dp, Color.White.copy(alpha = .35f), CircleShape))
        Box(Modifier.align(Alignment.Center).offset {
            IntOffset((direction.x * 43.dp.toPx()).roundToInt(), (direction.y * 43.dp.toPx()).roundToInt())
        }.size(62.dp).clip(CircleShape).background(Color(0xCCDBE9DC)).border(2.dp, Color.White.copy(alpha = .7f), CircleShape))
        Text("MOVE", Modifier.align(Alignment.BottomCenter).padding(bottom = 17.dp), color = Color.White.copy(alpha = .65f), fontSize = 8.sp, fontWeight = FontWeight.Black)
    }
}

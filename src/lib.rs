use bevy_app::{App, Update};
use bevy_ecs::prelude::*;
use std::cell::RefCell;

const DT: f64 = 1.0 / 60.0;
#[link(wasm_import_module = "browser")]
extern "C" {
    fn clear_at(x: f64, y: f64) -> i32;
    fn visible(x: f64, y: f64) -> i32;
    fn player_frame(x: f64, y: f64, speed: i32, face: i32, dir: i32);
    fn enemy_frame(id: i32, x: f64, y: f64, hp: i32, wind: f64, flash: f64, dead: f64);
    fn damage_enemy(id: i32, amount: i32, killed: i32);
    fn damage_player(amount: i32);
    fn begin_swing();
}
#[derive(Component, Clone, Copy)]
struct Point {
    x: f64,
    y: f64,
}
impl Point {
    fn distance(self, b: Self) -> f64 {
        ((self.x - b.x).powi(2) + (self.y - b.y).powi(2)).sqrt()
    }
    fn travel(&mut self, dx: f64, dy: f64) {
        // Each fixed step moves at most 2.1 pixels. Resolve axes separately for wall sliding.
        if unsafe { clear_at(self.x + dx, self.y) } != 0 {
            self.x += dx
        }
        if unsafe { clear_at(self.x, self.y + dy) } != 0 {
            self.y += dy
        }
    }
}
#[derive(Component)]
struct Enemy {
    id: i32,
    kind: usize,
    home: Point,
    hp: i32,
    max: i32,
    wind: f64,
    cd: f64,
    flash: f64,
    dead: f64,
}
#[derive(Resource)]
struct Hero {
    pos: Point,
    dx: f64,
    dy: f64,
    flags: i32,
    time: f64,
    power: i32,
    armor: i32,
}
const RUN: i32 = 1;
const CAST: i32 = 2;
const ATTACK: i32 = 4;
const AIR: i32 = 8;
const INVULNERABLE: i32 = 16;
fn walk(mut h: ResMut<Hero>) {
    let (x, y) = (h.dx, h.dy);
    let len = (x * x + y * y).sqrt();
    let mut speed = 0;
    let mut face = 0;
    let mut dir = 0;
    if len > 0.15 && h.flags & CAST == 0 {
        speed = if h.flags & RUN != 0 { 2 } else { 1 };
        let rate = if speed == 2 { 126.0 } else { 76.0 };
        h.pos.travel(x * DT * rate / len, y * DT * rate / len);
        if x.abs() > 0.15 {
            face = x.signum() as i32
        }
        if y.abs() > x.abs() {
            dir = y.signum() as i32
        }
    }
    unsafe { player_frame(h.pos.x, h.pos.y, speed, face, dir) }
}
fn fight(h: Res<Hero>, mut enemies: Query<(&mut Point, &mut Enemy)>) {
    let attacking = h.flags & ATTACK != 0 && h.flags & CAST == 0;
    if attacking {
        unsafe { begin_swing() }
    }
    let mut protected = h.flags & (AIR | INVULNERABLE) != 0;
    for (mut pos, mut m) in &mut enemies {
        if m.dead > h.time {
            continue;
        }
        let d = pos.distance(h.pos);
        if d > 385.0 {
            continue;
        }
        let boss = m.kind == 3;
        let mut damage = 0;
        if attacking
            && d <= if boss { 44.0 } else { 33.0 }
            && unsafe { visible((pos.x + h.pos.x) / 2.0, (pos.y + h.pos.y) / 2.0) } != 0
        {
            damage = h.power + if h.flags & AIR != 0 { 5 } else { 0 };
            m.hp -= damage;
            m.flash = 0.14;
        }
        let killed = m.hp <= 0;
        if killed {
            m.dead = h.time + if boss { 90.0 } else { 24.0 };
            m.wind = 0.0;
            m.hp = m.max;
            *pos = m.home;
        } else {
            m.cd -= DT;
            m.flash = (m.flash - DT).max(0.0);
            if m.wind > 0.0 {
                m.wind = (m.wind - DT).max(0.0);
                if m.wind == 0.0 {
                    m.cd = if !boss {
                        1.1
                    } else if m.hp < 190 {
                        0.61
                    } else {
                        1.18
                    };
                    if !protected && d < (if boss { 54.0 } else { 24.0 }) {
                        protected = true;
                        unsafe { damage_player(([8, 12, 16, 28][m.kind] - h.armor).max(2)) }
                    }
                }
            } else if d < (if boss { 38.0 } else { 17.0 }) {
                if m.cd <= 0.0 {
                    m.wind = if boss { 0.67 } else { 0.38 }
                }
            } else {
                let dest = if d < (if boss { 174.0 } else { 104.0 }) && pos.distance(m.home) < 220.0
                {
                    h.pos
                } else {
                    m.home
                };
                let dist = pos.distance(dest);
                if dist > 3.0 {
                    let rate =
                        DT * (if boss {
                            36.0
                        } else {
                            22.0 + 5.0 * m.kind as f64
                        }) / dist;
                    let (dx, dy) = ((dest.x - pos.x) * rate, (dest.y - pos.y) * rate);
                    pos.travel(dx, dy)
                }
            }
        }
        unsafe {
            enemy_frame(m.id, pos.x, pos.y, m.hp, m.wind, m.flash, m.dead);
            if damage > 0 {
                damage_enemy(m.id, damage, killed as i32)
            }
        }
    }
}
thread_local! {static GAME:RefCell<App>=RefCell::new({let mut app=App::new();app.add_systems(Update,(walk,fight).chain());app});}
#[no_mangle]
pub extern "C" fn spawn_enemy(id: i32, kind: usize, x: f64, y: f64, hp: i32, dead: f64) {
    GAME.with(|game| {
        let home = Point { x, y };
        game.borrow_mut().world_mut().spawn((
            home,
            Enemy {
                id,
                kind,
                home,
                hp,
                max: hp,
                wind: 0.0,
                cd: 0.0,
                flash: 0.0,
                dead,
            },
        ));
    });
}
#[no_mangle]
pub extern "C" fn fixed_step(
    x: f64,
    y: f64,
    dx: f64,
    dy: f64,
    flags: i32,
    time: f64,
    power: i32,
    armor: i32,
) {
    GAME.with(|game| {
        let mut app = game.borrow_mut();
        app.insert_resource(Hero {
            pos: Point { x, y },
            dx,
            dy,
            flags,
            time,
            power,
            armor,
        });
        app.update();
    });
}

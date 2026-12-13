use serde::{Deserialize, Serialize};
use wasm_bindgen::prelude::*;

const W: usize = 10;
const H: usize = 20;
type Board = Vec<Vec<Option<String>>>;

#[derive(Deserialize)] struct Request { board: Board, piece: Piece }
#[derive(Deserialize)] struct Piece { kind: String, x: i32, rotation: i32 }
#[derive(Serialize)] struct Plan { rotation: i32, x: i32, commands: Vec<String>, score: i32 }
#[derive(Serialize)] struct Candidate { rotation: i32, x: i32, score: i32 }

#[wasm_bindgen]
pub fn choose_bot_move(input: JsValue) -> Result<JsValue, JsValue> {
    let r: Request = serde_wasm_bindgen::from_value(input).map_err(|e| JsValue::from_str(&e.to_string()))?;
    let before = board_summary(&r.board);
    let mut best: Option<(Plan, i32, (i32, i32, i32), bool)> = None;
    for rotation in 0..4 { for x in -2..(W as i32 + 2) {
        let Some((board, y, lines)) = drop_piece(&r.board, &r.piece.kind, rotation, x) else { continue };
        let immediate = score(&board, lines) as f64;
        let future = future_score(&board);
        let score = (immediate * 0.72 + future * 0.28) as i32 + y * -20;
        let current = board_summary(&board);
        let safe = current.0 <= if before.0 >= 7 { before.0 } else { 12 } && current.2 <= before.2;
        let better = best.as_ref().map(|(p, _, _, old_safe)| {
            (safe && !*old_safe) || (safe == *old_safe && score > p.score)
        }).unwrap_or(true);
        if better {
            let mut commands = Vec::new();
            for _ in 0..((rotation - r.piece.rotation + 4) % 4) { commands.push("rotate".to_string()) }
            for _ in 0..(r.piece.x - x).max(0) { commands.push("left".to_string()) }
            for _ in 0..(x - r.piece.x).max(0) { commands.push("right".to_string()) }
            best = Some((Plan { rotation, x, commands, score }, score, current, safe));
        }
        let _ = y;
    }}
    serde_wasm_bindgen::to_value(&best.map(|b| b.0)).map_err(|e| JsValue::from_str(&e.to_string()))
}

#[wasm_bindgen]
pub fn analyze_candidates(input: JsValue) -> Result<JsValue, JsValue> {
    let r: Request = serde_wasm_bindgen::from_value(input).map_err(|e| JsValue::from_str(&e.to_string()))?;
    let mut out = Vec::new();
    for rotation in 0..4 { for x in -2..(W as i32 + 2) { if let Some((board, _, lines)) = drop_piece(&r.board, &r.piece.kind, rotation, x) { out.push(Candidate { rotation, x, score: score(&board, lines) }); } }}
    serde_wasm_bindgen::to_value(&out).map_err(|e| JsValue::from_str(&e.to_string()))
}

fn cells(kind: &str, rotation: i32, x: i32, y: i32) -> Vec<(i32, i32)> {
    let mut p = match kind { "I" => vec![(0,1),(1,1),(2,1),(3,1)], "O" => vec![(1,0),(2,0),(1,1),(2,1)], "T" => vec![(1,0),(0,1),(1,1),(2,1)], "S" => vec![(1,0),(2,0),(0,1),(1,1)], "Z" => vec![(0,0),(1,0),(1,1),(2,1)], "J" => vec![(0,0),(0,1),(1,1),(2,1)], _ => vec![(2,0),(0,1),(1,1),(2,1)] };
    for _ in 0..rotation { p = p.into_iter().map(|(a,b)| (3-b,a)).collect() }
    let min_x = p.iter().map(|v| v.0).min().unwrap(); let min_y = p.iter().map(|v| v.1).min().unwrap();
    p.into_iter().map(|(a,b)| (a-min_x+x,b-min_y+y)).collect()
}
fn drop_piece(board: &Board, kind: &str, rotation: i32, x: i32) -> Option<(Board, i32, i32)> {
    let valid = |y: i32| cells(kind, rotation, x, y).iter().all(|(a,b)| *a >= 0 && *a < W as i32 && *b >= 0 && *b < H as i32 && board[*b as usize][*a as usize].is_none());
    if !valid(0) { return None }
    let mut y = 0; while valid(y + 1) { y += 1 }
    let mut next = board.clone(); for (a,b) in cells(kind, rotation, x, y) { next[b as usize][a as usize] = Some(kind.to_string()) }
    let kept: Vec<_> = next.into_iter().filter(|row| row.iter().any(|c| c.is_none())).collect(); let lines = H - kept.len();
    Some((vec![vec![None; W]; lines].into_iter().chain(kept).collect(), y, lines as i32))
}
fn score(board: &Board, lines: i32) -> i32 {
    let mut heights = [0; W]; let mut holes = 0;
    for x in 0..W { let mut found = false; for y in 0..H { if board[y][x].is_some() { if !found { heights[x] = (H-y) as i32 }; found = true } else if found { holes += 1 } } }
    let aggregate: i32 = heights.iter().sum(); let bump: i32 = heights.windows(2).map(|p| (p[0]-p[1]).abs()).sum();
    let sealed = sealed_holes(board);
    let mut wells = 0; let mut deepest = 0;
    for x in 0..W { let left = if x == 0 { H as i32 } else { heights[x-1] }; let right = if x + 1 == W { H as i32 } else { heights[x+1] }; if heights[x] + 2 < left.min(right) { let d = left.min(right) - heights[x]; wells += d; deepest = deepest.max(d); } }
    let mut unsupported = 0; let mut support = 0; for y in 0..H { for x in 0..W { if board[y][x].is_some() { if y + 1 < H && board[y+1][x].is_none() { unsupported += 1; } if y + 1 == H || board[y+1][x].is_some() { support += 1; } if x > 0 && board[y][x-1].is_some() { support += 1; } if x + 1 < W && board[y][x+1].is_some() { support += 1; } } } }
    let line_reward = [0, 120, 420, 900, 1800][lines.clamp(0, 4) as usize];
    line_reward - aggregate * 8 - holes * 240 - sealed * 360 - bump * 3 - wells * 72 - deepest * 45 - unsupported * 28 + support * 16 + (heights.iter().filter(|h| **h == H as i32).count() as i32) * 3000
}

fn future_score(board: &Board) -> f64 {
    let mut total = 0.0; let mut count = 0;
    for kind in ["I", "O", "T", "S", "Z", "J", "L"] {
        let mut best = -100000i32;
        for rotation in 0..4 { for x in -2..(W as i32 + 2) {
            if let Some((next, _, lines)) = drop_piece(board, kind, rotation, x) { best = best.max(score(&next, lines)); }
        }}
        if best > -100000 { total += best as f64; count += 1; }
    }
    if count == 0 { -100000.0 } else { total / count as f64 }
}

fn board_summary(board: &Board) -> (i32, i32, i32) {
    let mut heights=[0;W]; let mut holes=0;
    for x in 0..W { let mut found=false; for y in 0..H { if board[y][x].is_some() { if !found { heights[x]=(H-y) as i32; } found=true; } else if found { holes+=1; } } }
    (*heights.iter().max().unwrap_or(&0), heights.iter().sum(), holes)
}

fn sealed_holes(board: &Board) -> i32 {
    let mut reachable = vec![vec![false; W]; H]; let mut queue = Vec::new();
    for x in 0..W { if board[0][x].is_none() { reachable[0][x] = true; queue.push((x, 0)); } }
    let mut i = 0; while i < queue.len() { let (x,y) = queue[i]; i += 1; for (dx,dy) in [(1,0),(-1,0),(0,1),(0,-1)] { let nx=x as i32+dx; let ny=y as i32+dy; if nx>=0&&nx<W as i32&&ny>=0&&ny<H as i32 { let (ux,uy)=(nx as usize,ny as usize); if board[uy][ux].is_none()&&!reachable[uy][ux] { reachable[uy][ux]=true; queue.push((ux,uy)); } } } }
    (0..H).flat_map(|y|(0..W).map(move|x|(x,y))).filter(|(x,y)|board[*y][*x].is_none()&&!reachable[*y][*x]).count() as i32
}

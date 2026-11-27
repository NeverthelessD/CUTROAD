package main

// 1.6.0 자막 디자인 그림: 위치 · 크기(비율) · 나타나기 — capstyle.js 와 같은 값인지 확인

import (
	"image"
	"image/color"
	"image/png"
	"math"
	"os"
	"path/filepath"
	"testing"
)

func TestTextAnimMatchesPage(t *testing.T) {
	// 값은 capstyle.js CR.textAnim 을 node 로 돌린 결과
	cases := []struct {
		anim  string
		dt    float64
		chars int
		want  textAnimV
	}{
		{"pop", 0.1, 5, textAnimV{0.7142857142857144, 0.9534448979591837, 0, 1}},
		{"pop", 0.3, 5, textAnimV{1, 1.010739918367347, 0, 1}},
		{"fade", 0.2, 5, textAnimV{0.691358024691358, 1, 0, 1}},
		{"rise", 0.15, 5, textAnimV{0.75, 1, 0.01220703125, 1}},
		{"type", 0.3, 12, textAnimV{1, 1, 0, 0.5}},
		{"type", 2, 3, textAnimV{1, 1, 0, 1}},
		{"none", 0, 0, textAnimV{1, 1, 0, 1}},
	}
	for _, c := range cases {
		g := textAnim(c.anim, c.dt, c.chars)
		if math.Abs(g.a-c.want.a) > 1e-9 || math.Abs(g.s-c.want.s) > 1e-9 || math.Abs(g.dy-c.want.dy) > 1e-9 || math.Abs(g.wipe-c.want.wipe) > 1e-9 {
			t.Errorf("%s %.2f: got %+v want %+v", c.anim, c.dt, g, c.want)
		}
	}
}

func TestTextImagePlacedAndAnimated(t *testing.T) {
	dir := t.TempDir()
	// 화면이 1280×720 에 맞춰 그린 200×100 그림 (빨강) → 결과 640×360 이면 반으로 줄어 놓여야 해요
	src := image.NewNRGBA(image.Rect(0, 0, 200, 100))
	for i := 0; i < len(src.Pix); i += 4 {
		src.Pix[i], src.Pix[i+3] = 255, 255
	}
	p := filepath.Join(dir, "cap.png")
	f, _ := os.Create(p)
	png.Encode(f, src)
	f.Close()
	x := textSpec{text: "*안녕*", img: p, fx: 100.0 / 1280, fy: 500.0 / 720, fw: 200.0 / 1280, fh: 100.0 / 720, anim: "type", chars: 12}
	ta := makeTextArt(x, 640, 360)
	if ta == nil || ta.x != 50 || ta.y != 250 || ta.img.Rect.Dx() != 100 || ta.img.Rect.Dy() != 50 {
		t.Fatalf("위치/크기: %+v", ta)
	}
	red := func(img *image.RGBA, x, y int) bool { c := img.RGBAAt(x, y); return c.R > 200 && c.G < 40 }
	frame := func() *image.RGBA { o := newRGBA(640, 360); fillRGBA(o, 0, 0, 0, 255); return o }

	o := frame()
	drawTextArt(o, ta, textAnim("none", 0, 0), 360)
	if !red(o, 60, 260) || !red(o, 140, 290) || red(o, 160, 260) {
		t.Fatal("나타나기 없음: 그림이 제자리에 없어요")
	}
	o = frame()
	drawTextArt(o, ta, textAnim("type", 0.3, 12), 360) // 절반만
	if !red(o, 70, 270) || red(o, 130, 270) {
		t.Fatal("타자: 왼쪽 절반만 보여야 해요")
	}
	o = frame()
	drawTextArt(o, ta, textAnim("pop", 0, 0), 360) // 시작 순간 = 안 보임
	if red(o, 100, 275) {
		t.Fatal("톡: 처음엔 안 보여야 해요")
	}
	o = frame()
	drawTextArt(o, ta, textAnimV{1, 1, 0.1, 1}, 360) // 36px 아래로
	if red(o, 100, 255) || !red(o, 100, 300) {
		t.Fatal("올라오기: 아래로 밀려 있어야 해요")
	}
	// 그림이 없으면 예전처럼 글자를 직접 그려요 (별표는 빼고)
	if ta := makeTextArt(textSpec{text: "*안녕*", pos: "bottom", size: "m", box: true}, 640, 360); ta == nil && loadTextFont() != nil {
		t.Fatal("예전 글자 그리기 실패")
	}
	_ = color.RGBA{}
}

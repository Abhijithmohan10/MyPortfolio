import os
from PIL import Image, ImageDraw, ImageFont

img_path = 'public/Textures/WallExt.jpg'
img = Image.open(img_path).convert('RGB')
pixels = img.load()
w, h = img.size

img_clean = img.copy()
clean_pixels = img_clean.load()

# 1. Erase region Y: 110 to 585 smoothly using surrounding clean wall texture
y_top_clean = 90
y_bot_clean = 600

for y in range(100, 595):
    alpha = (y - 100) / (595 - 100)
    for x in range(40, 860):
        r_top, g_top, b_top = pixels[x, y_top_clean]
        r_bot, g_bot, b_bot = pixels[x, y_bot_clean]
        r_new = int((1 - alpha) * r_top + alpha * r_bot)
        g_new = int((1 - alpha) * g_top + alpha * g_bot)
        b_new = int((1 - alpha) * b_top + alpha * b_bot)
        clean_pixels[x, y] = (r_new, g_new, b_new)

draw = ImageDraw.Draw(img_clean)

# Load Bangers font
font_size = 85
font = ImageFont.truetype('public/fonts/Bangers.ttf', font_size)

text_line1 = "ABHI'S"
text_line2 = "HOUSE"

# Calculate bounding boxes
bbox1 = font.getbbox(text_line1)
bbox2 = font.getbbox(text_line2)

w1, h1 = bbox1[2] - bbox1[0], bbox1[3] - bbox1[1]
w2, h2 = bbox2[2] - bbox2[0], bbox2[3] - bbox2[1]

# Position centered in the upper wall area (Y: 130 to 330)
center_x = 440
y1_pos = 135
y2_pos = y1_pos + h1 + 10

text_fill = (205, 218, 212)
outline_fill = (45, 60, 52)
shadow_fill = (25, 35, 30)

# Draw Line 1 (ABHI'S)
x1_pos = center_x - w1 // 2
# Shadow & Outline
for dx, dy in [(-3, -3), (-3, 3), (3, -3), (3, 3), (-2, 0), (2, 0), (0, -2), (0, 2), (4, 4), (5, 5)]:
    color = shadow_fill if (dx > 3 or dy > 3) else outline_fill
    draw.text((x1_pos + dx, y1_pos + dy), text_line1, font=font, fill=color)
draw.text((x1_pos, y1_pos), text_line1, font=font, fill=text_fill)

# Draw Line 2 (HOUSE)
x2_pos = center_x - w2 // 2
# Shadow & Outline
for dx, dy in [(-3, -3), (-3, 3), (3, -3), (3, 3), (-2, 0), (2, 0), (0, -2), (0, 2), (4, 4), (5, 5)]:
    color = shadow_fill if (dx > 3 or dy > 3) else outline_fill
    draw.text((x2_pos + dx, y2_pos + dy), text_line2, font=font, fill=color)
draw.text((x2_pos, y2_pos), text_line2, font=font, fill=text_fill)

# Save updated WallExt.jpg texture
img_clean.save(img_path)
print(f"Successfully updated {img_path} with ABHI'S HOUSE in correct green lettering at Y: 135..330!")

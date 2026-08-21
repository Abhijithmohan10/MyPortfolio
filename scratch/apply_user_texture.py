import os
from PIL import Image, ImageDraw, ImageFont

for img_path in ['public/Textures/WallExt.png', 'dist/Textures/WallExt.png']:
    if not os.path.exists(img_path):
        continue
    img = Image.open(img_path).convert('RGB')
    pixels = img.load()
    w, h = img.size

    # Region where MAXIME HOUSE text is located
    x_min, x_max = 50, 850
    y_min, y_max = 345, 585

    img_clean = img.copy()
    clean_pixels = img_clean.load()

    # Interpolate background texture smoothly to erase MAXIME HOUSE
    for y in range(y_min, y_max + 1):
        alpha = (y - y_min) / (y_max - y_min)
        for x in range(x_min, x_max + 1):
            r_top, g_top, b_top = pixels[x, y_min - 15]
            r_bot, g_bot, b_bot = pixels[x, y_max + 15]
            r_new = int((1 - alpha) * r_top + alpha * r_bot)
            g_new = int((1 - alpha) * g_top + alpha * g_bot)
            b_new = int((1 - alpha) * b_top + alpha * b_bot)
            clean_pixels[x, y] = (r_new, g_new, b_new)

    draw = ImageDraw.Draw(img_clean)

    # Load font
    font_size = 90
    font = ImageFont.truetype('public/fonts/Bangers.ttf', font_size)

    text_line1 = "ABHI'S"
    text_line2 = "HOUSE"

    # Calculate text dimensions
    bbox1 = font.getbbox(text_line1)
    bbox2 = font.getbbox(text_line2)

    w1, h1 = bbox1[2] - bbox1[0], bbox1[3] - bbox1[1]
    w2, h2 = bbox2[2] - bbox2[0], bbox2[3] - bbox2[1]

    center_x = (x_min + x_max) // 2
    y1_pos = y_min + 15
    y2_pos = y1_pos + h1 + 25

    text_color = (130, 35, 40)
    shadow_color = (70, 15, 20)

    # Draw Line 1 (ABHI'S)
    x1_pos = center_x - w1 // 2
    for dx, dy in [(3, 3), (2, 2), (1, 1)]:
        draw.text((x1_pos + dx, y1_pos + dy), text_line1, font=font, fill=shadow_color)
    draw.text((x1_pos, y1_pos), text_line1, font=font, fill=text_color)

    # Draw Line 2 (HOUSE)
    x2_pos = center_x - w2 // 2
    for dx, dy in [(3, 3), (2, 2), (1, 1)]:
        draw.text((x2_pos + dx, y2_pos + dy), text_line2, font=font, fill=shadow_color)
    draw.text((x2_pos, y2_pos), text_line2, font=font, fill=text_color)

    # Save updated WallExt.jpg texture
    img_clean.save(img_path)
    print(f"Successfully updated {img_path} with ABHI'S HOUSE!")

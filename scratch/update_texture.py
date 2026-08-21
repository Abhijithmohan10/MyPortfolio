from PIL import Image, ImageDraw, ImageFont

img = Image.open('public/Textures/WallExt.jpg')
draw = ImageDraw.Draw(img)

# Clean region for 'HOUSE' (y: 190 to 290, x: 330 to 540)
for x in range(330, 540):
    top_color = img.getpixel((x, 130))
    bot_color = img.getpixel((x, 300))
    for y in range(190, 290):
        factor = (y - 190) / 100.0
        blended = tuple(int(top_color[i] * (1 - factor) + bot_color[i] * factor) for i in range(3))
        img.putpixel((x, y), blended)

font = ImageFont.truetype('public/fonts/Bangers.ttf', 72)

# Render shadow
draw.text((345, 195), 'HOME', font=font, fill=(20, 20, 20))
# Render outline
draw.text((342, 192), 'HOME', font=font, fill=(0, 0, 0), stroke_width=6, stroke_fill=(0, 0, 0))
# Render main text
draw.text((340, 190), 'HOME', font=font, fill=(216, 236, 228))

img.save('public/Textures/WallExt.jpg')
img.save('dist/Textures/WallExt.jpg')

crop = img.crop((320, 100, 540, 300))
crop.save('scratch/crop_home.jpg')
print("Successfully updated WallExt.jpg texture to ABHI'S HOME!")

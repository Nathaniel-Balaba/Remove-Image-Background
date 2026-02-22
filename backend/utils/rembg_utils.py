from rembg import remove
from PIL import Image
import io


def remove_background(input_path: str) -> Image.Image:
    """
    Remove background from image at input_path.
    Returns a PIL Image with transparent background (RGBA).
    """
    with open(input_path, "rb") as f:
        input_data = f.read()

    output_data = remove(input_data)
    result_image = Image.open(io.BytesIO(output_data)).convert("RGBA")
    return result_image

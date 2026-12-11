package com.iozycore.core.application.share;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;

/**
 * The photo of a profile as the server keeps it: the centre square of what was
 * sent, {@value #SIDE} px, encoded again as JPEG. The bytes the browser sent are
 * never stored nor served: only pixels decoded here leave again, so a file that
 * only claims to be an image (or carries anything else) does not.
 */
public final class AvatarImage {

    static final int SIDE = 256;
    static final int MAX_BYTES = 3 * 1024 * 1024;
    /** Checked before decoding: a tiny file can claim a huge image and fill the memory. */
    private static final int MAX_PIXEL_SIDE = 8000;
    static final String UNREADABLE = "Image illisible : envoie une photo en JPEG ou en PNG.";

    private AvatarImage() {
    }

    /** @throws IllegalArgumentException empty, too large, or not an image this server reads */
    public static byte[] square(byte[] upload) {
        if (upload == null || upload.length == 0) {
            throw new IllegalArgumentException("Aucune image reçue.");
        }
        if (upload.length > MAX_BYTES) {
            throw new IllegalArgumentException("Image trop lourde : 3 Mo au plus.");
        }
        BufferedImage source = decode(upload);
        int side = Math.min(source.getWidth(), source.getHeight());
        BufferedImage square = new BufferedImage(SIDE, SIDE, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = square.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            // JPEG has no transparency: a transparent PNG gets a white ground, not a black one.
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, SIDE, SIDE);
            int x = (source.getWidth() - side) / 2;
            int y = (source.getHeight() - side) / 2;
            g.drawImage(source, 0, 0, SIDE, SIDE, x, y, x + side, y + side, null);
        } finally {
            g.dispose();
        }
        return jpeg(square);
    }

    private static BufferedImage decode(byte[] upload) {
        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(upload))) {
            Iterator<ImageReader> readers = input == null ? null : ImageIO.getImageReaders(input);
            if (readers == null || !readers.hasNext()) {
                throw new IllegalArgumentException(UNREADABLE);
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(input, true, true);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width < 1 || height < 1 || width > MAX_PIXEL_SIDE || height > MAX_PIXEL_SIDE) {
                    throw new IllegalArgumentException(UNREADABLE);
                }
                return reader.read(0);
            } finally {
                reader.dispose();
            }
        } catch (IOException | RuntimeException e) {
            if (e instanceof IllegalArgumentException refused && UNREADABLE.equals(refused.getMessage())) {
                throw refused;
            }
            throw new IllegalArgumentException(UNREADABLE, e);
        }
    }

    private static byte[] jpeg(BufferedImage image) {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ImageOutputStream output = ImageIO.createImageOutputStream(out)) {
            writer.setOutput(output);
            ImageWriteParam param = writer.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            param.setCompressionQuality(0.88f);
            writer.write(null, new IIOImage(image, null, null), param);
        } catch (IOException e) {
            throw new IllegalStateException("JPEG encoding failed", e);
        } finally {
            writer.dispose();
        }
        return out.toByteArray();
    }
}

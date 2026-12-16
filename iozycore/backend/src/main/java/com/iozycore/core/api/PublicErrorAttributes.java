package com.iozycore.core.api;

import com.iozycore.core.application.NotFoundException;
import org.springframework.boot.web.error.ErrorAttributeOptions;
import org.springframework.boot.web.servlet.error.DefaultErrorAttributes;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

/**
 * The message of an error leaves the server only when somebody wrote it for the
 * reader. The message of any other exception names classes, columns or files: it
 * stays in the logs, and the web client shows its own French sentence.
 */
@Component
public class PublicErrorAttributes extends DefaultErrorAttributes {

    @Override
    public Map<String, Object> getErrorAttributes(WebRequest request, ErrorAttributeOptions options) {
        Map<String, Object> attributes = super.getErrorAttributes(request, options);
        Throwable error = getError(request);
        if (error != null && !(error instanceof ResponseStatusException) && !(error instanceof NotFoundException)) {
            attributes.remove("message");
        }
        return attributes;
    }
}

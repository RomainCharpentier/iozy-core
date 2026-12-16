package com.iozycore.core.api;

import jakarta.servlet.RequestDispatcher;
import org.junit.jupiter.api.Test;
import org.springframework.boot.web.error.ErrorAttributeOptions;
import org.springframework.boot.web.error.ErrorAttributeOptions.Include;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class PublicErrorAttributesTest {

    private final PublicErrorAttributes attributes = new PublicErrorAttributes();

    @Test
    void a_message_written_for_the_reader_goes_out() {
        assertThat(answerTo(new ResponseStatusException(HttpStatus.CONFLICT, "3 tomes y sont encore rattachés")))
                .containsEntry("message", "3 tomes y sont encore rattachés");
    }

    @Test
    void an_internal_message_stays_in() {
        assertThat(answerTo(new NullPointerException("Cannot invoke \"Entity.title()\" because \"entity\" is null")))
                .doesNotContainKey("message").containsKey("status");
    }

    private Map<String, Object> answerTo(Exception error) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        // What the server sets before it asks for the error page.
        request.setAttribute(RequestDispatcher.ERROR_MESSAGE,
                error instanceof ResponseStatusException refusal ? refusal.getReason() : error.getMessage());
        attributes.resolveException(request, new MockHttpServletResponse(), null, error);
        return attributes.getErrorAttributes(new ServletWebRequest(request),
                ErrorAttributeOptions.of(Include.MESSAGE, Include.STATUS));
    }
}

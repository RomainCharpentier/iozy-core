package com.iozycore.core.api.share;

import com.iozycore.core.application.share.FriendsActivity;
import com.iozycore.core.application.share.PublicProfile;
import com.iozycore.core.application.share.SharedSpace;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

/**
 * The profile of the signed-in account, which is its public page (/u/pseudo):
 * open or closed, its photo, its favorite works.
 */
@RestController
@RequestMapping("/api/share/profile")
@Tag(name = "Sharing")
@RequiredArgsConstructor
public class ProfileController {

    private final PublicProfile publicProfile;
    private final FriendsActivity activity;

    public record ProfileVisibilityDto(boolean open) {
    }

    public record ActivitySharingDto(boolean shared) {
    }

    public record RatingsSharingDto(boolean shared) {
    }

    public record AvatarDto(long avatarVersion) {
    }

    @Operation(summary = "Whether the public page of the account is open - true unless its owner closed it")
    @GetMapping
    public ProfileVisibilityDto current() {
        return new ProfileVisibilityDto(publicProfile.isPublic());
    }

    @Operation(summary = "Open or close the public page of the account")
    @PutMapping
    public ProfileVisibilityDto change(@RequestBody ProfileVisibilityDto request) {
        publicProfile.setPublic(request.open());
        return new ProfileVisibilityDto(publicProfile.isPublic());
    }

    @Operation(summary = "Whether friends see what the account adds, rates and finishes - false unless its owner said so")
    @GetMapping("/activity")
    public ActivitySharingDto activitySharing() {
        return new ActivitySharingDto(activity.isShared());
    }

    @Operation(summary = "Let friends see what the account adds, rates and finishes, or stop")
    @PutMapping("/activity")
    public ActivitySharingDto changeActivitySharing(@RequestBody ActivitySharingDto request) {
        activity.setShared(request.shared());
        return activitySharing();
    }

    @Operation(summary = "Whether the public page shows the ratings - false unless its owner said so")
    @GetMapping("/ratings")
    public RatingsSharingDto ratingsSharing() {
        return new RatingsSharingDto(publicProfile.showsRatings());
    }

    @Operation(summary = "Show the ratings on the public page, to any visitor, or stop")
    @PutMapping("/ratings")
    public RatingsSharingDto changeRatingsSharing(@RequestBody RatingsSharingDto request) {
        publicProfile.setShowsRatings(request.shared());
        return ratingsSharing();
    }

    @Operation(summary = "The profile of the signed-in account, even closed or empty: its public page, with all its own ratings and comments")
    @GetMapping("/space")
    public SharedSpace space() {
        return publicProfile.mine();
    }

    @Operation(summary = "The ids of the favorite works, the oldest first")
    @GetMapping("/favorites")
    public List<UUID> favorites() {
        return publicProfile.favoriteIds();
    }

    @Operation(summary = "Put a work in the favorites, last or just before another one. 404 when the work does not exist, 409 when there are already 10")
    @PutMapping("/favorites/{entityId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void addFavorite(@PathVariable UUID entityId, @RequestParam(required = false) UUID before) {
        publicProfile.addFavorite(entityId, before);
    }

    @Operation(summary = "Take a work out of the favorites")
    @DeleteMapping("/favorites/{entityId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeFavorite(@PathVariable UUID entityId) {
        publicProfile.removeFavorite(entityId);
    }

    @Operation(summary = "The photo of the signed-in account, a square JPEG. 404 without photo")
    @GetMapping("/avatar")
    public ResponseEntity<byte[]> avatar() {
        return publicProfile.myAvatar()
                .map(PublicProfileController::jpeg)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @Operation(summary = "Set the photo: the centre square is kept, encoded again as JPEG. "
            + "400 with the reason when the file is not a JPEG or PNG image, or weighs more than 3 MB")
    @PutMapping(path = "/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public AvatarDto setAvatar(@RequestPart("image") MultipartFile image) throws IOException {
        return new AvatarDto(publicProfile.setAvatar(image.getBytes()));
    }

    @Operation(summary = "Remove the photo: the initials of the pseudo come back")
    @DeleteMapping("/avatar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeAvatar() {
        publicProfile.removeAvatar();
    }
}

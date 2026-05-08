package com.examguard.security;

import com.examguard.entity.User;
import com.examguard.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmail(email).orElse(null);

        if (user == null) {
            // Auto-create Faculty if they sign in via Clerk but don't exist in our DB yet.
            // Students are always pre-created by Faculty via invite, so any unknown email
            // arriving here via a Clerk token is treated as a new Faculty account.
            user = User.builder()
                    .name(email.split("@")[0]) // Temporary name until profile is updated
                    .email(email)
                    .password("CLERK_AUTH") // Placeholder – Clerk handles auth
                    .role(User.Role.FACULTY)
                    .authProvider(User.AuthProvider.GOOGLE)
                    .enabled(true)
                    .build();
            user = userRepository.save(user);
        }

        return CustomUserDetails.build(user);
    }

    /**
     * Fallback lookup when the Clerk JWT has no "email" claim – uses the Clerk
     * user-id stored in the googleId column (set during Google OAuth flow).
     * Returns null (rather than throwing) so the filter can handle the miss gracefully.
     */
    public UserDetails loadUserByClerkId(String clerkId) {
        return userRepository.findByGoogleId(clerkId)
                .map(CustomUserDetails::build)
                .orElse(null);
    }
}

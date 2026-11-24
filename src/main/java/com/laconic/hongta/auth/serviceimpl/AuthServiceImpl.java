package com.laconic.hongta.auth.serviceimpl;

import com.laconic.hongta.auth.dto.request.ChangePasswordRequest;
import com.laconic.hongta.auth.dto.request.LoginRequest;
import com.laconic.hongta.auth.dto.response.LoginResponse;
import com.laconic.hongta.auth.dto.response.MeResponse;
import com.laconic.hongta.auth.model.AppUser;
import com.laconic.hongta.auth.repository.AuthRepository;
import com.laconic.hongta.auth.service.AuthService;
import com.laconic.hongta.auth.validation.ChangePasswordValidator;
import com.laconic.hongta.auth.validation.LoginValidator;
import com.laconic.hongta.common.AccessGuard;
import com.laconic.hongta.common.BusinessException;
import com.laconic.hongta.common.ForbiddenException;
import com.laconic.hongta.common.HongtaPrincipal;
import com.laconic.hongta.common.JwtService;
import com.laconic.hongta.user.model.UserDraft;
import com.laconic.hongta.user.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthServiceImpl implements AuthService {

    private final AuthRepository users;
    private final UserRepository userRepository;
    private final LoginValidator loginValidator;
    private final ChangePasswordValidator changePasswordValidator;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AccessGuard access;

    public AuthServiceImpl(AuthRepository users, UserRepository userRepository, LoginValidator loginValidator,
                            ChangePasswordValidator changePasswordValidator, PasswordEncoder passwordEncoder,
                            JwtService jwtService, AccessGuard access) {
        this.users = users;
        this.userRepository = userRepository;
        this.loginValidator = loginValidator;
        this.changePasswordValidator = changePasswordValidator;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.access = access;
    }

    @Override
    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        loginValidator.validate(request);
        AppUser user = users.findByEmail(request.email().trim())
                .orElseThrow(() -> new ForbiddenException("Unknown email or password"));
        if (!"Y".equalsIgnoreCase(user.activeFlag()) || !passwordEncoder.matches(request.password(), user.passwordHash())) {
            throw new ForbiddenException("Unknown email or password");
        }
        return new LoginResponse(jwtService.create(user.userId(), user.email()), toMe(user));
    }

    @Override
    @Transactional
    public LoginResponse register(LoginRequest request) {
        loginValidator.validate(request);
        String email = request.email().trim().toLowerCase();
        if (userRepository.emailTaken(email, null)) {
            throw new BusinessException("Email already exists");
        }
        long id = userRepository.insert(new UserDraft(email, passwordEncoder.encode(request.password()), email,
                null, null, "member", null, "Y", "N"));
        AppUser user = users.findById(id).orElseThrow(() -> new ForbiddenException("User was not created"));
        return new LoginResponse(jwtService.create(user.userId(), user.email()), toMe(user));
    }

    @Override
    @Transactional(readOnly = true)
    public MeResponse me() {
        return toMe(loadCurrent());
    }

    @Override
    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        changePasswordValidator.validate(request);
        AppUser user = loadCurrent();
        if (!passwordEncoder.matches(request.currentPassword(), user.passwordHash())) {
            throw new ForbiddenException("Current password is wrong");
        }
        userRepository.updatePassword(user.userId(), passwordEncoder.encode(request.newPassword()));
    }

    private AppUser loadCurrent() {
        HongtaPrincipal principal = access.current();
        return users.findById(principal.userId())
                .orElseThrow(() -> new ForbiddenException("User is no longer active"));
    }

    public static MeResponse toMe(AppUser user) {
        return new MeResponse(user.userId(), user.email(), user.displayName(), user.department(), user.extraDepts(),
                user.roleCode(), user.positionKey(), "Y".equalsIgnoreCase(user.paulFlag()), user.pages(), user.caps());
    }
}

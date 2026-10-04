import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: any;

  beforeEach(async () => {
    authService = {
      register: jest.fn(),
      login: jest.fn(),
      verifyEmail: jest.fn(),
      forgotPassword: jest.fn(),
      resetPassword: jest.fn(),
      refreshAccessToken: jest.fn(),
      logout: jest.fn(),
      getProfile: jest.fn(),
      validateGoogleUser: jest.fn(),
      getFrontendUrl: jest.fn().mockReturnValue('http://localhost:3000'),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: authService,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should delegate register to authService', async () => {
    const dto = { email: 't@e.com', username: 'u', password: 'p' };
    authService.register.mockResolvedValue({ message: 'ok' });

    const res = await controller.register(dto);
    expect(authService.register).toHaveBeenCalledWith(dto);
    expect(res).toEqual({ message: 'ok' });
  });

  it('should delegate login to authService', async () => {
    const dto = { email: 't@e.com', password: 'p' };
    authService.login.mockResolvedValue({ accessToken: 'a' });

    const res = await controller.login(dto);
    expect(authService.login).toHaveBeenCalledWith(dto);
    expect(res).toEqual({ accessToken: 'a' });
  });

  it('should delegate verifyEmail to authService', async () => {
    authService.verifyEmail.mockResolvedValue({ message: 'verified' });

    const res = await controller.verifyEmail('token-123');
    expect(authService.verifyEmail).toHaveBeenCalledWith('token-123');
    expect(res).toEqual({ message: 'verified' });
  });

  it('should delegate forgotPassword to authService', async () => {
    const dto = { email: 't@e.com' };
    authService.forgotPassword.mockResolvedValue({ message: 'sent' });

    const res = await controller.forgotPassword(dto);
    expect(authService.forgotPassword).toHaveBeenCalledWith(dto);
    expect(res).toEqual({ message: 'sent' });
  });

  it('should delegate resetPassword to authService', async () => {
    const dto = { token: 't', newPassword: 'p' };
    authService.resetPassword.mockResolvedValue({ message: 'reset' });

    const res = await controller.resetPassword(dto);
    expect(authService.resetPassword).toHaveBeenCalledWith(dto);
    expect(res).toEqual({ message: 'reset' });
  });

  it('should delegate refresh to authService', async () => {
    const dto = { refreshToken: 'r' };
    authService.refreshAccessToken.mockResolvedValue({ accessToken: 'new' });

    const res = await controller.refresh(dto);
    expect(authService.refreshAccessToken).toHaveBeenCalledWith(dto);
    expect(res).toEqual({ accessToken: 'new' });
  });

  it('should delegate logout to authService with user id from req', async () => {
    const req = { user: { id: 'u1' } };
    authService.logout.mockResolvedValue({ message: 'logged out' });

    const res = await controller.logout(req);
    expect(authService.logout).toHaveBeenCalledWith('u1');
    expect(res).toEqual({ message: 'logged out' });
  });

  it('should delegate getProfile to authService with user id from req', async () => {
    const req = { user: { id: 'u1' } };
    authService.getProfile.mockResolvedValue({ id: 'u1', username: 'alex' });

    const res = await controller.getProfile(req);
    expect(authService.getProfile).toHaveBeenCalledWith('u1');
    expect(res).toEqual({ id: 'u1', username: 'alex' });
  });

  it('should handle googleAuthRedirect and redirect to frontend with tokens', async () => {
    const req = { user: { email: 'g@g.com' } };
    const res = { redirect: jest.fn() } as any;
    authService.validateGoogleUser.mockResolvedValue({
      accessToken: 'token-g',
      refreshToken: 'refresh-g',
    });

    await controller.googleAuthRedirect(req, res);

    expect(authService.validateGoogleUser).toHaveBeenCalledWith(req.user);
    expect(res.redirect).toHaveBeenCalledWith(
      'http://localhost:3000?token=token-g&refreshToken=refresh-g',
    );
  });
});

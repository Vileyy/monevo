/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
jest.mock(
  '../../generated/prisma/client',
  () => ({
    PrismaClient: class {},
  }),
  { virtual: true },
);
import { AuthController } from '../../src/auth/auth.controller';
import { AuthService } from '../../src/auth/auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            register: jest.fn().mockResolvedValue({ accessToken: 'token' }),
            login: jest.fn().mockResolvedValue({ accessToken: 'token' }),
            guestLogin: jest.fn().mockResolvedValue({ accessToken: 'token' }),
          },
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('register', () => {
    it('should call authService.register', async () => {
      const registerDto = {
        email: 'test@example.com',
        password: 'password123',
        name: 'Test',
      };
      const result = await controller.register(registerDto);
      expect(service.register).toHaveBeenCalledWith(registerDto);
      expect(result).toEqual({ accessToken: 'token' });
    });
  });

  describe('login', () => {
    it('should call authService.login', async () => {
      const loginDto = { email: 'test@example.com', password: 'password123' };
      const result = await controller.login(loginDto);
      expect(service.login).toHaveBeenCalledWith(loginDto);
      expect(result).toEqual({ accessToken: 'token' });
    });
  });

  describe('guestLogin', () => {
    it('should pass the Accept-Language hint to authService.guestLogin', async () => {
      const result = await controller.guestLogin('vi-VN,vi;q=0.9');
      expect(service.guestLogin).toHaveBeenCalledWith('vi-VN,vi;q=0.9');
      expect(result).toEqual({ accessToken: 'token' });
    });

    it('should work without an Accept-Language header', async () => {
      const result = await controller.guestLogin();
      expect(service.guestLogin).toHaveBeenCalledWith(undefined);
      expect(result).toEqual({ accessToken: 'token' });
    });
  });
});

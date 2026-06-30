const mockUpdateSuperuser = jest.fn();

jest.mock('./controllers/auth', () => ({
  updateSuperuser: mockUpdateSuperuser,
}));

describe('runCLICommands', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
  });

  const loadCommandsWithArgv = (argv) => {
    jest.doMock('./cli', () => ({
      yargs: { argv },
    }));
    return require('./commands');
  };

  it('should do nothing when no updatesuperuser command is passed', () => {
    const { runCLICommands } = loadCommandsWithArgv({ _: [] });

    runCLICommands();

    expect(mockUpdateSuperuser).not.toHaveBeenCalled();
  });

  it('should call process.exit(1) when updatesuperuser is passed without password or is_superuser', () => {
    const { runCLICommands } = loadCommandsWithArgv({
      _: ['updatesuperuser'],
      id: 1,
    });

    const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
    const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('process.exit');
    });

    expect(() => runCLICommands()).toThrow('process.exit');

    expect(consoleSpy).toHaveBeenCalledWith(
      'Please provide either the --password or --is_superuser flag when using the updateuser command.',
    );
    expect(exitSpy).toHaveBeenCalledWith(1);

    consoleSpy.mockRestore();
    exitSpy.mockRestore();
  });

  it('should call updateSuperuser with password when provided', () => {
    const { runCLICommands } = loadCommandsWithArgv({
      _: ['updatesuperuser'],
      id: 1,
      password: 'NewP@ss123',
    });

    runCLICommands();

    expect(mockUpdateSuperuser).toHaveBeenCalledWith({
      id: 1,
      password: 'NewP@ss123',
      is_superuser: undefined,
    });
  });

  it('should call updateSuperuser with is_superuser when provided', () => {
    const { runCLICommands } = loadCommandsWithArgv({
      _: ['updatesuperuser'],
      id: 2,
      is_superuser: true,
    });

    runCLICommands();

    expect(mockUpdateSuperuser).toHaveBeenCalledWith({
      id: 2,
      password: undefined,
      is_superuser: true,
    });
  });

  it('should call updateSuperuser with both password and is_superuser', () => {
    const { runCLICommands } = loadCommandsWithArgv({
      _: ['updatesuperuser'],
      id: 3,
      password: 'Str0ng#Pass',
      is_superuser: false,
    });

    runCLICommands();

    expect(mockUpdateSuperuser).toHaveBeenCalledWith({
      id: 3,
      password: 'Str0ng#Pass',
      is_superuser: false,
    });
  });

  it('should not call updateSuperuser when is_superuser is undefined and no password', () => {
    const { runCLICommands } = loadCommandsWithArgv({
      _: ['updatesuperuser'],
      id: 5,
      is_superuser: undefined,
    });

    const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('process.exit');
    });
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

    expect(() => runCLICommands()).toThrow('process.exit');
    expect(mockUpdateSuperuser).not.toHaveBeenCalled();

    exitSpy.mockRestore();
    consoleSpy.mockRestore();
  });
});

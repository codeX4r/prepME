export const forgotPasswordMailTemplate = (url) => {

    return `
        <h2>Welcome to PrepMe</h2>

        <p>Reset your Password</p>

        <a href="${url}">
          Reset
        </a>

        <p>This link expires in 15 minutes.</p>
    `;

};
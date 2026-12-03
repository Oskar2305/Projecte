import { createClient } from './node_modules/@supabase/supabase-js/dist/index.mjs';

const supabaseUrl = 'https://eqnojuxynuokpiwzcuwd.supabase.co';
const supabaseKey = 'sb_publishable_L_-xNh4JAAFyzq8j2hCASA_V1eaYLbA';

export const supabase = createClient(supabaseUrl, supabaseKey, {
    db: { schema: 'hopeQuest' }
});

export async function readUsers() {
    const { data: accounts, error } = await supabase
        .from('Compte')
        .select('idCompte, fotoPerfil, nomCompte, punts');

    if (error) {
        console.error('Error, no data found.', error);
        return [];
    }

    let users = [
        { iduser: null, picture: "pfp_5.png", pname: "WDG", points: 666 },
    ];

    accounts.forEach(account => {
        let newUser = {
            iduser: account.idCompte,
            picture: account.fotoPerfil,
            pname: account.nomCompte,
            points: account.punts
        };
        users.push(newUser);
    });

    return users;
}

export async function saveUser(user, pass) {
    let random = Math.floor(Math.random() * 5) + 1;

    const { error } = await supabase
        .from('Compte')
        .insert([
            {
                nomCompte: user,
                password: pass,
                punts: 0,
                fotoPerfil: `pfp_${random}.png`
            }
        ]);

    if (error) {
        console.error('Error, unavailable username.', error);
        return false;
    }

    return true;
}

export async function checkLogin(user, pass) {
    const { data, error } = await supabase
        .from('Compte')
        .select('nomCompte')
        .eq('nomCompte', user)
        .eq('password', pass)
        .maybeSingle();

    if (error) {
        console.error('Error comprovant el login.', error);
        return false;
    }

    return data !== null;
}

export async function updateUserPicture(username, newPicture) {
    const { error } = await supabase
        .from('Compte')
        .update({ fotoPerfil: newPicture })
        .eq('nomCompte', username);

    if (error) {
        console.error('Error actualitzant foto de perfil:', error);
        return false;
    }

    return true;
}

export async function getUserAchievements(idCompte) {
    console.log("Fetching achievements for idCompte:", idCompte);
    if (idCompte == null) return [];

    const { data, error } = await supabase
        .from('CompteLogros')
        .select('idLogros')
        .eq('idCompte', idCompte);

    console.log("CompteLogros result:", { data, error });

    if (error) {
        console.error('Error carregant els assoliments:', error);
        return [];
    }

    return (data || []).map(row => Number(row.idLogros));
}
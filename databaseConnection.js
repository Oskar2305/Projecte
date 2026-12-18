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
        { iduser: null, picture: "wdg.png", pname: "WDG", points: 666 },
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

export async function saveCompletedQuest(nomCompte, nombreMissio) {
    const idCompte = await getCompteId(nomCompte);

    const { error: errorInsert } = await supabase
        .from('CompteMissions')
        .update(
            {
                isCompleted: true,
                isCurrently: false,
            }
        )
        .eq('idCompte', idCompte)
        .eq('idMissio', nombreMissio);

    if (errorInsert) {
        console.error('Error guardant les dades:', errorInsert);
        return [];
    }
}

export async function getMissionCompletedList(nomCompte) {
    const idCompte = await getCompteId(nomCompte);

    const { data: completed, error: err } = await supabase
        .from('CompteMissions')
        .select('idMissio')
        .eq('idCompte', idCompte)
        .eq('isCompleted', true);

    if (!completed) return [];
    return completed.map(item => item.idMissio);
}

export async function getMissionCompleted(nomCompte, nombreMissio) {
    if (!nomCompte || !nombreMissio) return false;
    const idCompte = await getCompteId(nomCompte);

    const { data: completed, error: err } = await supabase
        .from('CompteMissions')
        .select('isCompleted')
        .eq('idCompte', idCompte)
        .eq('idMissio', nombreMissio)
        .maybeSingle();

    if (err) {
        console.error('Error al obtener missionCompleted:', err);
        return false;
    }

    return completed?.isCompleted ?? false;
}

export async function getMissionCurrentlyBool(nomCompte, nombreMissio) {
    const idCompte = await getCompteId(nomCompte);

    const { data: currently, error: err } = await supabase
        .from('CompteMissions')
        .select('isCurrently')
        .eq('idCompte', idCompte)
        .eq('idMissio', nombreMissio)
        .maybeSingle();

    if (err) {
        console.error('Error al obtener isCurrently:', err);
        return false;
    }

    return currently?.isCurrently ?? false;
}

export async function updatePoints(nomCompte, punts) {
    const idCompte = await getCompteId(nomCompte);

    const { data, error: errP } = await supabase
        .from('Compte')
        .select('punts')
        .eq('idCompte', idCompte)
        .single();

    if (errP) {
        console.error('Error amb llegir punts:', errP);
        return [];
    }

    console.log(data.punts)
    const nousPunts = (data.punts || 0) + punts;
    console.log(nousPunts);

    const { error: updErr } = await supabase
        .from('Compte')
        .update({ punts: nousPunts })
        .eq('idCompte', idCompte);

    if (updErr) {
        console.error('Error amb update:', updErr);
        return [];
    }
}

export async function createMissionStatus(nomCompte, nombreMissio) {
    const idCompte = await getCompteId(nomCompte);

    const { error: updErr } = await supabase
        .from('CompteMissions')
        .insert([
            {
                idMissio: nombreMissio,
                isCompleted: false,
                idCompte: idCompte,
                isCurrently: true
            }
        ]);

    if (updErr) {
        console.error('Error amb update:', updErr);
        return [];
    }
}

async function getCompteId(nomCompte) {
    if (!nomCompte) return null;

    const { data, error } = await supabase
        .from('Compte')
        .select('idCompte')
        .eq('nomCompte', nomCompte)
        .single();

    if (error) {
        console.error('Error carregant els assoliments:', error);
        return [];
    }

    return data.idCompte;
}
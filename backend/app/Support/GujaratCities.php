<?php

namespace App\Support;

class GujaratCities
{
    /** @return list<string> */
    public static function all(): array
    {
        $cities = [
            'Ahmedabad',
            'Ahwa',
            'Amreli',
            'Anand',
            'Ankleshwar',
            'Aravalli',
            'Banaskantha',
            'Bardoli',
            'Bharuch',
            'Bhavnagar',
            'Bhuj',
            'Botad',
            'Chhota Udaipur',
            'Dahod',
            'Dang',
            'Deesa',
            'Devbhoomi Dwarka',
            'Dwarka',
            'Gandhidham',
            'Gandhinagar',
            'Gir Somnath',
            'Godhra',
            'Himmatnagar',
            'Jamnagar',
            'Junagadh',
            'Kalol',
            'Khambhalia',
            'Kheda',
            'Kutch',
            'Lunawada',
            'Mahisagar',
            'Mehsana',
            'Modasa',
            'Morbi',
            'Nadiad',
            'Narmada',
            'Navsari',
            'Palanpur',
            'Panchmahal',
            'Patan',
            'Porbandar',
            'Rajkot',
            'Rajpipla',
            'Sabarkantha',
            'Surat',
            'Surendranagar',
            'Tapi',
            'Vadodara',
            'Valsad',
            'Vapi',
            'Veraval',
            'Vyara',
        ];

        $cities = array_values(array_unique($cities));
        sort($cities, SORT_STRING);

        return $cities;
    }
}

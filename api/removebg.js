const SUPABASE_URL =
    'https://skhvturpodaimjjpjmtx.supabase.co'

const SUPABASE_KEY =
    'sb_publishable_3Xuz2rzkutg9ivHlfmLTYA_uX5iI-tJ'

const API_URL =
    'https://api2.pixelcut.app/image/matte/v1'

export default async function handler(req, res){

    if(req.method !== 'POST'){
        return res.status(405).json({
            error:'Method Not Allowed'
        })
    }

    const authorization =
        req.headers.authorization || ''

    if(!authorization.startsWith('Bearer ')){
        return res.status(401).json({
            error:'يجب تسجيل الدخول أولًا'
        })
    }

    const accessToken =
        authorization.substring(7)

    try{

        const userResponse =
            await fetch(
                `${SUPABASE_URL}/auth/v1/user`,
                {
                    method:'GET',
                    headers:{
                        apikey:SUPABASE_KEY,
                        Authorization:
                            `Bearer ${accessToken}`
                    }
                }
            )

        if(!userResponse.ok){
            return res.status(401).json({
                error:'الجلسة غير صالحة أو انتهت'
            })
        }

        const contentType =
            req.headers['content-type'] || ''

        if(!contentType.includes('multipart/form-data')){
            return res.status(400).json({
                error:'يجب إرسال صورة'
            })
        }

        const chunks = []

        for await(const chunk of req){
            chunks.push(
                Buffer.isBuffer(chunk)
                    ? chunk
                    : Buffer.from(chunk)
            )
        }

        const body =
            Buffer.concat(chunks)

        const upstreamResponse =
            await fetch(
                API_URL,
                {
                    method:'POST',
                    headers:{
                        Accept:
                            'application/json, text/plain, */*',
                        'Content-Type':
                            contentType,
                        'x-locale':
                            'en',
                        'x-client-version':
                            'web:pixa.com:4a5b0af2'
                    },
                    body
                }
            )

        const upstreamType =
            upstreamResponse.headers.get('content-type') || ''

        const buffer =
            Buffer.from(
                await upstreamResponse.arrayBuffer()
            )

        res.statusCode =
            upstreamResponse.status

        res.setHeader(
            'Content-Type',
            upstreamType ||
            'application/octet-stream'
        )

        if(
            upstreamType.includes('image/')
        ){
            return res.send(buffer)
        }

        const text =
            buffer.toString('utf-8')

        try{
            return res.send(
                JSON.parse(text)
            )
        }catch{
            return res.send({
                raw:text
            })
        }

    }catch(error){

        console.error(error)

        return res.status(500).json({
            error:
                error?.message ||
                'حدث خطأ في الخادم'
        })
    }
          }
